from __future__ import annotations

import ast
import sys
from pathlib import Path

APP_ROOT = Path(__file__).resolve().parents[1] / "app"
LOWER_LEVEL_AREAS = {"ai", "contracts", "core", "domain", "models", "utils"}


def _module_name(path: Path) -> str:
    parts = list(path.relative_to(APP_ROOT).with_suffix("").parts)
    if parts[-1] == "__init__":
        parts.pop()
    return ".".join(("app", *parts))


def _relative_import(module: str, level: int, current_package: str) -> str:
    package_parts = current_package.split(".")
    parent_parts = package_parts[: len(package_parts) - level + 1]
    return ".".join((*parent_parts, *(module.split(".") if module else ())))


def _imports(tree: ast.Module, module_name: str, *, is_package: bool) -> set[str]:
    current_package = module_name if is_package else module_name.rpartition(".")[0]
    imports: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imports.update(alias.name for alias in node.names)
        elif isinstance(node, ast.ImportFrom):
            imported_module = node.module or ""
            target = (
                _relative_import(imported_module, node.level, current_package)
                if node.level
                else imported_module
            )
            if target:
                imports.update(f"{target}.{alias.name}" for alias in node.names)
    return imports


def _is_module_or_submodule(imported: str, module: str) -> bool:
    return imported == module or imported.startswith(f"{module}.")


def _direct_database_calls(tree: ast.Module) -> list[str]:
    violations: list[str] = []
    for node in ast.walk(tree):
        if (
            isinstance(node, ast.Call)
            and isinstance(node.func, ast.Attribute)
            and isinstance(node.func.value, ast.Name)
            and node.func.value.id in {"db", "session"}
        ):
            call = f"{node.func.value.id}.{node.func.attr}()"
            violations.append(f"line {node.lineno}: direct database call '{call}'")
    return violations


def _settings_example_violations() -> list[str]:
    settings_path = APP_ROOT / "core" / "config.py"
    example_path = APP_ROOT.parent / ".env.example"
    root = APP_ROOT.parent.parent
    settings_tree = ast.parse(
        settings_path.read_text(encoding="utf-8"), filename=str(settings_path)
    )
    settings_class = next(
        (
            node
            for node in settings_tree.body
            if isinstance(node, ast.ClassDef) and node.name == "Settings"
        ),
        None,
    )
    if settings_class is None:
        return [f"{settings_path.relative_to(root)}: Settings class not found"]

    settings_fields = {
        node.target.id.upper()
        for node in settings_class.body
        if isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name)
    }
    example_keys: dict[str, list[int]] = {}
    for line_number, line in enumerate(example_path.read_text(encoding="utf-8").splitlines(), 1):
        entry = line.strip()
        if not entry or entry.startswith("#"):
            continue
        key, separator, _ = entry.partition("=")
        if not separator or not key.isidentifier() or key != key.upper():
            return [f"{example_path.relative_to(root)}:{line_number}: invalid environment setting"]
        example_keys.setdefault(key, []).append(line_number)

    violations = [
        f"{example_path.relative_to(root)}:{line_numbers[1]}: duplicate environment setting '{key}'"
        for key, line_numbers in example_keys.items()
        if len(line_numbers) > 1
    ]
    violations.extend(
        f"{example_path.relative_to(root)}: "
        f"Settings field '{key.lower()}' is missing from the example"
        for key in sorted(settings_fields - example_keys.keys())
    )
    violations.extend(
        f"{example_path.relative_to(root)}: '{key}' is not a Settings field"
        for key in sorted(example_keys.keys() - settings_fields)
    )
    return violations


def _find_import_cycle(graph: dict[str, set[str]]) -> list[str] | None:
    state: dict[str, int] = {}
    stack: list[str] = []

    def visit(module: str) -> list[str] | None:
        state[module] = 1
        stack.append(module)
        for dependency in sorted(graph[module]):
            if state.get(dependency) == 1:
                return [*stack[stack.index(dependency) :], dependency]
            if state.get(dependency, 0) == 0:
                cycle = visit(dependency)
                if cycle:
                    return cycle
        stack.pop()
        state[module] = 2
        return None

    for module in sorted(graph):
        if state.get(module, 0) == 0:
            cycle = visit(module)
            if cycle:
                return cycle
    return None


def _resolve_module(imported: str, modules: set[str]) -> str | None:
    parts = imported.split(".")
    for end in range(len(parts), 1, -1):
        candidate = ".".join(parts[:end])
        if candidate in modules:
            return candidate
    return None


def _reachable_modules(graph: dict[str, set[str]], entrypoints: set[str]) -> set[str]:
    reachable = set(entrypoints)
    pending = list(entrypoints)
    while pending:
        for dependency in graph[pending.pop()]:
            if dependency in reachable:
                continue
            reachable.add(dependency)
            pending.append(dependency)
    return reachable


def main() -> int:
    violations = _settings_example_violations()
    source_files = sorted(APP_ROOT.rglob("*.py"))
    module_paths = {_module_name(path): path for path in source_files}
    modules = set(module_paths)
    package_modules = {_module_name(path) for path in source_files if path.name == "__init__.py"}
    graph: dict[str, set[str]] = {module: set() for module in modules}
    reachability_graph: dict[str, set[str]] = {module: set() for module in modules}

    for path in source_files:
        module = _module_name(path)
        parts = module.split(".")
        area = parts[1] if len(parts) > 1 else ""
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        relative_path = path.relative_to(APP_ROOT.parent.parent)

        for imported in _imports(tree, module, is_package=path.name == "__init__.py"):
            if area != "ai" and _is_module_or_submodule(imported, "app.ai.normalizer"):
                violations.append(
                    f"{relative_path}: AI normalizers are internal to app.ai ({imported})"
                )
            if area == "domain" and _is_module_or_submodule(imported, "fastapi"):
                violations.append(
                    f"{relative_path}: domain modules must not depend on FastAPI ({imported})"
                )
            if (
                area == "domain"
                and imported.startswith("app.")
                and not _is_module_or_submodule(imported, "app.domain")
            ):
                violations.append(
                    f"{relative_path}: domain modules must not depend on other "
                    f"application layers ({imported})"
                )
            imports_response_envelopes = _is_module_or_submodule(imported, "app.contracts.common")
            if imports_response_envelopes and area != "api":
                violations.append(
                    f"{relative_path}: HTTP response envelopes are API-only ({imported})"
                )
            if _is_module_or_submodule(imported, "app.schemas"):
                violations.append(
                    f"{relative_path}: legacy app.schemas models must move to app.contracts "
                    f"({imported})"
                )
            if area == "contracts" and _is_module_or_submodule(imported, "fastapi"):
                violations.append(
                    f"{relative_path}: application contracts must not depend on FastAPI "
                    f"({imported})"
                )
            if not imported.startswith("app."):
                continue
            import_parts = imported.split(".")
            target_area = import_parts[1] if len(import_parts) > 1 else ""
            forbidden = (
                (target_area == "api" and (area in LOWER_LEVEL_AREAS or area == "services"))
                or (area in LOWER_LEVEL_AREAS and target_area == "services")
                or (area == "contracts" and target_area not in {"contracts", "domain"})
                or (area == "api" and target_area == "models")
            )
            if forbidden:
                violations.append(f"{relative_path}: '{module}' must not depend on '{imported}'")
            dependency = _resolve_module(imported, modules)
            if dependency:
                graph[module].add(dependency)
                reachability_graph[module].add(dependency)
                parent = dependency.rpartition(".")[0]
                while parent:
                    if parent in package_modules:
                        reachability_graph[module].add(parent)
                    parent = parent.rpartition(".")[0]

        if area == "api":
            violations.extend(
                f"{relative_path}: {message}" for message in _direct_database_calls(tree)
            )

    cycle = _find_import_cycle(graph)
    if cycle:
        violations.append(f"import cycle: {' -> '.join(cycle)}")

    entrypoints = {module for module in ("app", "app.main") if module in modules}
    unreachable_modules = sorted(modules - _reachable_modules(reachability_graph, entrypoints))
    violations.extend(
        f"{module_paths[module].relative_to(APP_ROOT.parent.parent)}: application module "
        "is unreachable from app.main"
        for module in unreachable_modules
    )

    if violations:
        print("Backend architecture check failed:", file=sys.stderr)
        for violation in violations:
            print(f"- {violation}", file=sys.stderr)
        return 1

    print(
        "Backend architecture check passed: no forbidden imports, cycles, API database access, "
        "unreachable application modules, or Settings/.env.example drift."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
