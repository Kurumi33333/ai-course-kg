# 生产页面组件与样式审查清单

当前静态导入依赖清单（barrel 导出可能包含未渲染的 UI 文件）。浏览器视觉尚未验收；此清单不代表各页优化已完成。

## 全局来源

- 样式入口：`frontend/src/styles/index.css`
- 视觉值：`frontend/src/styles/tokens`
- 公用控件：`frontend/src/components/primitives`、`frontend/src/components/ui`
- 背景：`frontend/src/App.vue`、`styles/shared/app-canvas.css`；泡泡仅首页显示。

## 页面依赖闭包

### DashboardPage

入口：`frontend/src/pages/DashboardPage.vue`

- `frontend/src/components/ui/alert/Alert.vue`
- `frontend/src/components/ui/alert/AlertDescription.vue`
- `frontend/src/components/ui/alert/AlertTitle.vue`
- `frontend/src/components/ui/badge/Badge.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/dialog/Dialog.vue`
- `frontend/src/components/ui/dialog/DialogClose.vue`
- `frontend/src/components/ui/dialog/DialogContent.vue`
- `frontend/src/components/ui/dialog/DialogDescription.vue`
- `frontend/src/components/ui/dialog/DialogFooter.vue`
- `frontend/src/components/ui/dialog/DialogHeader.vue`
- `frontend/src/components/ui/dialog/DialogOverlay.vue`
- `frontend/src/components/ui/dialog/DialogScrollContent.vue`
- `frontend/src/components/ui/dialog/DialogTitle.vue`
- `frontend/src/components/ui/dialog/DialogTrigger.vue`
- `frontend/src/components/ui/empty/Empty.vue`
- `frontend/src/components/ui/empty/EmptyContent.vue`
- `frontend/src/components/ui/empty/EmptyDescription.vue`
- `frontend/src/components/ui/empty/EmptyHeader.vue`
- `frontend/src/components/ui/empty/EmptyMedia.vue`
- `frontend/src/components/ui/empty/EmptyTitle.vue`
- `frontend/src/components/ui/field/Field.vue`
- `frontend/src/components/ui/field/FieldContent.vue`
- `frontend/src/components/ui/field/FieldDescription.vue`
- `frontend/src/components/ui/field/FieldError.vue`
- `frontend/src/components/ui/field/FieldGroup.vue`
- `frontend/src/components/ui/field/FieldLabel.vue`
- `frontend/src/components/ui/field/FieldLegend.vue`
- `frontend/src/components/ui/field/FieldSeparator.vue`
- `frontend/src/components/ui/field/FieldSet.vue`
- `frontend/src/components/ui/field/FieldTitle.vue`
- `frontend/src/components/ui/label/Label.vue`
- `frontend/src/components/ui/select/Select.vue`
- `frontend/src/components/ui/select/SelectContent.vue`
- `frontend/src/components/ui/select/SelectGroup.vue`
- `frontend/src/components/ui/select/SelectItem.vue`
- `frontend/src/components/ui/select/SelectItemText.vue`
- `frontend/src/components/ui/select/SelectLabel.vue`
- `frontend/src/components/ui/select/SelectScrollDownButton.vue`
- `frontend/src/components/ui/select/SelectScrollUpButton.vue`
- `frontend/src/components/ui/select/SelectSeparator.vue`
- `frontend/src/components/ui/select/SelectTrigger.vue`
- `frontend/src/components/ui/select/SelectValue.vue`
- `frontend/src/components/ui/separator/Separator.vue`
- `frontend/src/components/ui/skeleton/Skeleton.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/ui/table/Table.vue`
- `frontend/src/components/ui/table/TableBody.vue`
- `frontend/src/components/ui/table/TableCaption.vue`
- `frontend/src/components/ui/table/TableCell.vue`
- `frontend/src/components/ui/table/TableEmpty.vue`
- `frontend/src/components/ui/table/TableFooter.vue`
- `frontend/src/components/ui/table/TableHead.vue`
- `frontend/src/components/ui/table/TableHeader.vue`
- `frontend/src/components/ui/table/TableRow.vue`
- `frontend/src/components/ui/tabs/Tabs.vue`
- `frontend/src/components/ui/tabs/TabsContent.vue`
- `frontend/src/components/ui/tabs/TabsIndicator.vue`
- `frontend/src/components/ui/tabs/TabsList.vue`
- `frontend/src/components/ui/tabs/TabsTrigger.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/AppMaterialCard.vue`
- `frontend/src/components/primitives/EmptyState.vue`
- `frontend/src/components/primitives/PaperTexture.vue`
- `frontend/src/components/primitives/StatusBadge.vue`
- `frontend/src/components/dashboard/DashboardActivityTable.vue`
- `frontend/src/components/dashboard/DashboardBottomSection.vue`
- `frontend/src/components/dashboard/DashboardCourseOverview.vue`
- `frontend/src/components/dashboard/DashboardSectionCards.vue`
- `frontend/src/components/dashboard/DashboardSkeleton.vue`
- `frontend/src/components/dashboard/DashboardTaskDialog.vue`
- `frontend/src/components/dashboard/DashboardWelcome.vue`
- `frontend/src/components/motion/MotionPage.vue`

### CourseManagementPage

入口：`frontend/src/pages/CourseManagementPage.vue`

- `frontend/src/components/ui/alert/Alert.vue`
- `frontend/src/components/ui/alert/AlertDescription.vue`
- `frontend/src/components/ui/alert/AlertTitle.vue`
- `frontend/src/components/ui/badge/Badge.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/empty/Empty.vue`
- `frontend/src/components/ui/empty/EmptyContent.vue`
- `frontend/src/components/ui/empty/EmptyDescription.vue`
- `frontend/src/components/ui/empty/EmptyHeader.vue`
- `frontend/src/components/ui/empty/EmptyMedia.vue`
- `frontend/src/components/ui/empty/EmptyTitle.vue`
- `frontend/src/components/ui/label/Label.vue`
- `frontend/src/components/ui/separator/Separator.vue`
- `frontend/src/components/ui/skeleton/Skeleton.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/app/PageHeader.vue`
- `frontend/src/components/ui/select/Select.vue`
- `frontend/src/components/ui/select/SelectContent.vue`
- `frontend/src/components/ui/select/SelectGroup.vue`
- `frontend/src/components/ui/select/SelectItem.vue`
- `frontend/src/components/ui/select/SelectItemText.vue`
- `frontend/src/components/ui/select/SelectLabel.vue`
- `frontend/src/components/ui/select/SelectScrollDownButton.vue`
- `frontend/src/components/ui/select/SelectScrollUpButton.vue`
- `frontend/src/components/ui/select/SelectSeparator.vue`
- `frontend/src/components/ui/select/SelectTrigger.vue`
- `frontend/src/components/ui/select/SelectValue.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppCardLink.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/AppMaterialCard.vue`
- `frontend/src/components/primitives/AppSelectControl.vue`
- `frontend/src/components/primitives/EmptyState.vue`
- `frontend/src/components/primitives/ErrorState.vue`
- `frontend/src/components/primitives/PaperTexture.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenu.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuCheckboxItem.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuContent.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuGroup.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuItem.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuLabel.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuRadioGroup.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuRadioItem.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuSeparator.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuShortcut.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuSub.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuSubContent.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuSubTrigger.vue`
- `frontend/src/components/ui/dropdown-menu/DropdownMenuTrigger.vue`
- `frontend/src/components/ui/field/Field.vue`
- `frontend/src/components/ui/field/FieldContent.vue`
- `frontend/src/components/ui/field/FieldDescription.vue`
- `frontend/src/components/ui/field/FieldError.vue`
- `frontend/src/components/ui/field/FieldGroup.vue`
- `frontend/src/components/ui/field/FieldLabel.vue`
- `frontend/src/components/ui/field/FieldLegend.vue`
- `frontend/src/components/ui/field/FieldSeparator.vue`
- `frontend/src/components/ui/field/FieldSet.vue`
- `frontend/src/components/ui/field/FieldTitle.vue`
- `frontend/src/components/ui/input/Input.vue`
- `frontend/src/components/ui/liquid-button/LiquidButton.vue`
- `frontend/src/components/ui/sheet/Sheet.vue`
- `frontend/src/components/ui/sheet/SheetClose.vue`
- `frontend/src/components/ui/sheet/SheetContent.vue`
- `frontend/src/components/ui/sheet/SheetDescription.vue`
- `frontend/src/components/ui/sheet/SheetFooter.vue`
- `frontend/src/components/ui/sheet/SheetHeader.vue`
- `frontend/src/components/ui/sheet/SheetOverlay.vue`
- `frontend/src/components/ui/sheet/SheetTitle.vue`
- `frontend/src/components/ui/sheet/SheetTrigger.vue`
- `frontend/src/components/ui/textarea/Textarea.vue`
- `frontend/src/components/course/CourseCard.vue`
- `frontend/src/components/course/CourseCardSkeleton.vue`
- `frontend/src/components/course/CourseCover.vue`
- `frontend/src/components/course/CourseCreateSheet.vue`
- `frontend/src/components/course/CourseManagementFeatured.vue`
- `frontend/src/components/course/CourseManagementLibrary.vue`
- `frontend/src/components/course/CourseManagementLoadingState.vue`
- `frontend/src/components/course/CourseManagementQuickActions.vue`
- `frontend/src/components/motion/MotionPage.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/ErrorState.vue`
- `frontend/src/components/ui/button/Button.vue`

### CourseDetailPage

入口：`frontend/src/pages/CourseDetailPage.vue`

- `frontend/src/components/ui/alert/Alert.vue`
- `frontend/src/components/ui/alert/AlertDescription.vue`
- `frontend/src/components/ui/alert/AlertTitle.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/empty/Empty.vue`
- `frontend/src/components/ui/empty/EmptyContent.vue`
- `frontend/src/components/ui/empty/EmptyDescription.vue`
- `frontend/src/components/ui/empty/EmptyHeader.vue`
- `frontend/src/components/ui/empty/EmptyMedia.vue`
- `frontend/src/components/ui/empty/EmptyTitle.vue`
- `frontend/src/components/ui/skeleton/Skeleton.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/app/PageHeader.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/EmptyState.vue`
- `frontend/src/components/primitives/ErrorState.vue`
- `frontend/src/components/primitives/LoadingState.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/course/CourseCover.vue`
- `frontend/src/components/course/CourseDetailSkeleton.vue`
- `frontend/src/components/course/CourseDetailWorkflowBar.vue`
- `frontend/src/components/course/CourseExtractionWorkspace.vue`
- `frontend/src/components/course/CourseResourceWorkspace.vue`
- `frontend/src/components/course/CourseWorkflowNav.vue`
- `frontend/src/components/course/ExtractionTaskList.vue`
- `frontend/src/components/course/ResourceList.vue`
- `frontend/src/components/motion/MotionPage.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppFilePicker.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/ErrorState.vue`
- `frontend/src/components/ui/button/Button.vue`

### ReviewPage

入口：`frontend/src/pages/ReviewPage.vue`

- `frontend/src/components/ui/alert/Alert.vue`
- `frontend/src/components/ui/alert/AlertDescription.vue`
- `frontend/src/components/ui/alert/AlertTitle.vue`
- `frontend/src/components/ui/badge/Badge.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/empty/Empty.vue`
- `frontend/src/components/ui/empty/EmptyContent.vue`
- `frontend/src/components/ui/empty/EmptyDescription.vue`
- `frontend/src/components/ui/empty/EmptyHeader.vue`
- `frontend/src/components/ui/empty/EmptyMedia.vue`
- `frontend/src/components/ui/empty/EmptyTitle.vue`
- `frontend/src/components/ui/label/Label.vue`
- `frontend/src/components/ui/separator/Separator.vue`
- `frontend/src/components/ui/skeleton/Skeleton.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/app/PageHeader.vue`
- `frontend/src/components/motion/MotionPage.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/EmptyState.vue`
- `frontend/src/components/primitives/ErrorState.vue`
- `frontend/src/components/ui/select/Select.vue`
- `frontend/src/components/ui/select/SelectContent.vue`
- `frontend/src/components/ui/select/SelectGroup.vue`
- `frontend/src/components/ui/select/SelectItem.vue`
- `frontend/src/components/ui/select/SelectItemText.vue`
- `frontend/src/components/ui/select/SelectLabel.vue`
- `frontend/src/components/ui/select/SelectScrollDownButton.vue`
- `frontend/src/components/ui/select/SelectScrollUpButton.vue`
- `frontend/src/components/ui/select/SelectSeparator.vue`
- `frontend/src/components/ui/select/SelectTrigger.vue`
- `frontend/src/components/ui/select/SelectValue.vue`
- `frontend/src/components/primitives/AppSelectControl.vue`
- `frontend/src/components/primitives/StatusBadge.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/dialog/Dialog.vue`
- `frontend/src/components/ui/dialog/DialogClose.vue`
- `frontend/src/components/ui/dialog/DialogContent.vue`
- `frontend/src/components/ui/dialog/DialogDescription.vue`
- `frontend/src/components/ui/dialog/DialogFooter.vue`
- `frontend/src/components/ui/dialog/DialogHeader.vue`
- `frontend/src/components/ui/dialog/DialogOverlay.vue`
- `frontend/src/components/ui/dialog/DialogScrollContent.vue`
- `frontend/src/components/ui/dialog/DialogTitle.vue`
- `frontend/src/components/ui/dialog/DialogTrigger.vue`
- `frontend/src/components/ui/field/Field.vue`
- `frontend/src/components/ui/field/FieldContent.vue`
- `frontend/src/components/ui/field/FieldDescription.vue`
- `frontend/src/components/ui/field/FieldError.vue`
- `frontend/src/components/ui/field/FieldGroup.vue`
- `frontend/src/components/ui/field/FieldLabel.vue`
- `frontend/src/components/ui/field/FieldLegend.vue`
- `frontend/src/components/ui/field/FieldSeparator.vue`
- `frontend/src/components/ui/field/FieldSet.vue`
- `frontend/src/components/ui/field/FieldTitle.vue`
- `frontend/src/components/ui/input/Input.vue`
- `frontend/src/components/ui/progress/Progress.vue`
- `frontend/src/components/ui/select/Select.vue`
- `frontend/src/components/ui/select/SelectContent.vue`
- `frontend/src/components/ui/select/SelectGroup.vue`
- `frontend/src/components/ui/select/SelectItem.vue`
- `frontend/src/components/ui/select/SelectItemText.vue`
- `frontend/src/components/ui/select/SelectLabel.vue`
- `frontend/src/components/ui/select/SelectScrollDownButton.vue`
- `frontend/src/components/ui/select/SelectScrollUpButton.vue`
- `frontend/src/components/ui/select/SelectSeparator.vue`
- `frontend/src/components/ui/select/SelectTrigger.vue`
- `frontend/src/components/ui/select/SelectValue.vue`
- `frontend/src/components/ui/sheet/Sheet.vue`
- `frontend/src/components/ui/sheet/SheetClose.vue`
- `frontend/src/components/ui/sheet/SheetContent.vue`
- `frontend/src/components/ui/sheet/SheetDescription.vue`
- `frontend/src/components/ui/sheet/SheetFooter.vue`
- `frontend/src/components/ui/sheet/SheetHeader.vue`
- `frontend/src/components/ui/sheet/SheetOverlay.vue`
- `frontend/src/components/ui/sheet/SheetTitle.vue`
- `frontend/src/components/ui/sheet/SheetTrigger.vue`
- `frontend/src/components/ui/table/Table.vue`
- `frontend/src/components/ui/table/TableBody.vue`
- `frontend/src/components/ui/table/TableCaption.vue`
- `frontend/src/components/ui/table/TableCell.vue`
- `frontend/src/components/ui/table/TableEmpty.vue`
- `frontend/src/components/ui/table/TableFooter.vue`
- `frontend/src/components/ui/table/TableHead.vue`
- `frontend/src/components/ui/table/TableHeader.vue`
- `frontend/src/components/ui/table/TableRow.vue`
- `frontend/src/components/ui/tabs/Tabs.vue`
- `frontend/src/components/ui/tabs/TabsContent.vue`
- `frontend/src/components/ui/tabs/TabsIndicator.vue`
- `frontend/src/components/ui/tabs/TabsList.vue`
- `frontend/src/components/ui/tabs/TabsTrigger.vue`
- `frontend/src/components/ui/textarea/Textarea.vue`
- `frontend/src/components/review/ReviewBulkConfirmSheet.vue`
- `frontend/src/components/review/ReviewCandidateList.vue`
- `frontend/src/components/review/ReviewCandidateTable.vue`
- `frontend/src/components/review/ReviewCommandBar.vue`
- `frontend/src/components/review/ReviewDetailDialog.vue`
- `frontend/src/components/review/ReviewDetailForm.vue`
- `frontend/src/components/review/ReviewProgressPanel.vue`
- `frontend/src/components/review/ReviewTableSkeleton.vue`
- `frontend/src/components/ui/button/Button.vue`

### GraphPage

入口：`frontend/src/pages/GraphPage.vue`

- `frontend/src/components/ui/alert/Alert.vue`
- `frontend/src/components/ui/alert/AlertDescription.vue`
- `frontend/src/components/ui/alert/AlertTitle.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/empty/Empty.vue`
- `frontend/src/components/ui/empty/EmptyContent.vue`
- `frontend/src/components/ui/empty/EmptyDescription.vue`
- `frontend/src/components/ui/empty/EmptyHeader.vue`
- `frontend/src/components/ui/empty/EmptyMedia.vue`
- `frontend/src/components/ui/empty/EmptyTitle.vue`
- `frontend/src/components/ui/input/Input.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/ui/textarea/Textarea.vue`
- `frontend/src/components/app/PageHeader.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/select/Select.vue`
- `frontend/src/components/ui/select/SelectContent.vue`
- `frontend/src/components/ui/select/SelectGroup.vue`
- `frontend/src/components/ui/select/SelectItem.vue`
- `frontend/src/components/ui/select/SelectItemText.vue`
- `frontend/src/components/ui/select/SelectLabel.vue`
- `frontend/src/components/ui/select/SelectScrollDownButton.vue`
- `frontend/src/components/ui/select/SelectScrollUpButton.vue`
- `frontend/src/components/ui/select/SelectSeparator.vue`
- `frontend/src/components/ui/select/SelectTrigger.vue`
- `frontend/src/components/ui/select/SelectValue.vue`
- `frontend/src/components/primitives/AppActionLink.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/AppIconButton.vue`
- `frontend/src/components/primitives/AppSelectControl.vue`
- `frontend/src/components/primitives/EmptyState.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/checkbox/Checkbox.vue`
- `frontend/src/components/ui/input-group/InputGroup.vue`
- `frontend/src/components/ui/input-group/InputGroupAddon.vue`
- `frontend/src/components/ui/input-group/InputGroupButton.vue`
- `frontend/src/components/ui/input-group/InputGroupInput.vue`
- `frontend/src/components/ui/input-group/InputGroupText.vue`
- `frontend/src/components/ui/input-group/InputGroupTextarea.vue`
- `frontend/src/components/ui/popover/Popover.vue`
- `frontend/src/components/ui/popover/PopoverAnchor.vue`
- `frontend/src/components/ui/popover/PopoverContent.vue`
- `frontend/src/components/ui/popover/PopoverTrigger.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/graph/GraphCanvasControls.vue`
- `frontend/src/components/graph/GraphCanvasWorkspace.vue`
- `frontend/src/components/graph/GraphCommandBar.vue`
- `frontend/src/components/graph/KnowledgeGraph.vue`
- `frontend/src/components/layout/PageContainer.vue`
- `frontend/src/components/motion/MotionPage.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/primitives/AppActionLink.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/ErrorState.vue`

### SearchPage

入口：`frontend/src/pages/SearchPage.vue`

- `frontend/src/components/ui/alert/Alert.vue`
- `frontend/src/components/ui/alert/AlertDescription.vue`
- `frontend/src/components/ui/alert/AlertTitle.vue`
- `frontend/src/components/ui/badge/Badge.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/empty/Empty.vue`
- `frontend/src/components/ui/empty/EmptyContent.vue`
- `frontend/src/components/ui/empty/EmptyDescription.vue`
- `frontend/src/components/ui/empty/EmptyHeader.vue`
- `frontend/src/components/ui/empty/EmptyMedia.vue`
- `frontend/src/components/ui/empty/EmptyTitle.vue`
- `frontend/src/components/ui/input-group/InputGroup.vue`
- `frontend/src/components/ui/input-group/InputGroupAddon.vue`
- `frontend/src/components/ui/input-group/InputGroupButton.vue`
- `frontend/src/components/ui/input-group/InputGroupInput.vue`
- `frontend/src/components/ui/input-group/InputGroupText.vue`
- `frontend/src/components/ui/input-group/InputGroupTextarea.vue`
- `frontend/src/components/ui/input/Input.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/ui/textarea/Textarea.vue`
- `frontend/src/components/app/PageHeader.vue`
- `frontend/src/components/graph/KnowledgeGraph.vue`
- `frontend/src/components/motion/MotionPage.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/primitives/AppActionLink.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppCardLink.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/EmptyState.vue`
- `frontend/src/components/primitives/ErrorState.vue`
- `frontend/src/components/primitives/LoadingState.vue`
- `frontend/src/components/primitives/StatusBadge.vue`
- `frontend/src/components/search/SearchField.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/select/Select.vue`
- `frontend/src/components/ui/select/SelectContent.vue`
- `frontend/src/components/ui/select/SelectGroup.vue`
- `frontend/src/components/ui/select/SelectItem.vue`
- `frontend/src/components/ui/select/SelectItemText.vue`
- `frontend/src/components/ui/select/SelectLabel.vue`
- `frontend/src/components/ui/select/SelectScrollDownButton.vue`
- `frontend/src/components/ui/select/SelectScrollUpButton.vue`
- `frontend/src/components/ui/select/SelectSeparator.vue`
- `frontend/src/components/ui/select/SelectTrigger.vue`
- `frontend/src/components/ui/select/SelectValue.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/ui/tabs/Tabs.vue`
- `frontend/src/components/ui/tabs/TabsContent.vue`
- `frontend/src/components/ui/tabs/TabsIndicator.vue`
- `frontend/src/components/ui/tabs/TabsList.vue`
- `frontend/src/components/ui/tabs/TabsTrigger.vue`

### LearningPathPage

入口：`frontend/src/pages/LearningPathPage.vue`

- `frontend/src/components/ui/alert/Alert.vue`
- `frontend/src/components/ui/alert/AlertDescription.vue`
- `frontend/src/components/ui/alert/AlertTitle.vue`
- `frontend/src/components/ui/badge/Badge.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/empty/Empty.vue`
- `frontend/src/components/ui/empty/EmptyContent.vue`
- `frontend/src/components/ui/empty/EmptyDescription.vue`
- `frontend/src/components/ui/empty/EmptyHeader.vue`
- `frontend/src/components/ui/empty/EmptyMedia.vue`
- `frontend/src/components/ui/empty/EmptyTitle.vue`
- `frontend/src/components/ui/skeleton/Skeleton.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/app/PageHeader.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/primitives/AppActionLink.vue`
- `frontend/src/components/primitives/AppCardLink.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/StatusBadge.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/learning/LearningPathGuide.vue`
- `frontend/src/components/learning/LearningPathOverview.vue`
- `frontend/src/components/learning/LearningPathSkeleton.vue`
- `frontend/src/components/learning/LearningPathTimeline.vue`
- `frontend/src/components/motion/MotionPage.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/primitives/AppActionLink.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/EmptyState.vue`
- `frontend/src/components/primitives/ErrorState.vue`
- `frontend/src/components/ui/button/Button.vue`

### NodeDetailPage

入口：`frontend/src/pages/NodeDetailPage.vue`

- `frontend/src/components/ui/alert/Alert.vue`
- `frontend/src/components/ui/alert/AlertDescription.vue`
- `frontend/src/components/ui/alert/AlertTitle.vue`
- `frontend/src/components/ui/badge/Badge.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/empty/Empty.vue`
- `frontend/src/components/ui/empty/EmptyContent.vue`
- `frontend/src/components/ui/empty/EmptyDescription.vue`
- `frontend/src/components/ui/empty/EmptyHeader.vue`
- `frontend/src/components/ui/empty/EmptyMedia.vue`
- `frontend/src/components/ui/empty/EmptyTitle.vue`
- `frontend/src/components/ui/skeleton/Skeleton.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/app/PageHeader.vue`
- `frontend/src/components/layout/PageContainer.vue`
- `frontend/src/components/motion/MotionPage.vue`
- `frontend/src/components/node/NodeDetailSkeleton.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/primitives/AppActionLink.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppCardLink.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/EmptyState.vue`
- `frontend/src/components/primitives/ErrorState.vue`
- `frontend/src/components/primitives/StatusBadge.vue`
- `frontend/src/components/ui/badge/Badge.vue`

### ProfilePage

入口：`frontend/src/pages/ProfilePage.vue`

- `frontend/src/components/ui/badge/Badge.vue`
- `frontend/src/components/app/PageHeader.vue`
- `frontend/src/components/motion/MotionPage.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/primitives/AppActionLink.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/StatusBadge.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/tabs/Tabs.vue`
- `frontend/src/components/ui/tabs/TabsContent.vue`
- `frontend/src/components/ui/tabs/TabsIndicator.vue`
- `frontend/src/components/ui/tabs/TabsList.vue`
- `frontend/src/components/ui/tabs/TabsTrigger.vue`

### UsersPage

入口：`frontend/src/pages/UsersPage.vue`

- `frontend/src/components/ui/alert/Alert.vue`
- `frontend/src/components/ui/alert/AlertDescription.vue`
- `frontend/src/components/ui/alert/AlertTitle.vue`
- `frontend/src/components/ui/badge/Badge.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/skeleton/Skeleton.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/app/PageHeader.vue`
- `frontend/src/components/motion/MotionPage.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/ErrorState.vue`
- `frontend/src/components/primitives/StatusBadge.vue`
- `frontend/src/components/primitives/StatusBadge.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/input/Input.vue`
- `frontend/src/components/ui/select/Select.vue`
- `frontend/src/components/ui/select/SelectContent.vue`
- `frontend/src/components/ui/select/SelectGroup.vue`
- `frontend/src/components/ui/select/SelectItem.vue`
- `frontend/src/components/ui/select/SelectItemText.vue`
- `frontend/src/components/ui/select/SelectLabel.vue`
- `frontend/src/components/ui/select/SelectScrollDownButton.vue`
- `frontend/src/components/ui/select/SelectScrollUpButton.vue`
- `frontend/src/components/ui/select/SelectSeparator.vue`
- `frontend/src/components/ui/select/SelectTrigger.vue`
- `frontend/src/components/ui/select/SelectValue.vue`
- `frontend/src/components/ui/sheet/Sheet.vue`
- `frontend/src/components/ui/sheet/SheetClose.vue`
- `frontend/src/components/ui/sheet/SheetContent.vue`
- `frontend/src/components/ui/sheet/SheetDescription.vue`
- `frontend/src/components/ui/sheet/SheetFooter.vue`
- `frontend/src/components/ui/sheet/SheetHeader.vue`
- `frontend/src/components/ui/sheet/SheetOverlay.vue`
- `frontend/src/components/ui/sheet/SheetTitle.vue`
- `frontend/src/components/ui/sheet/SheetTrigger.vue`
- `frontend/src/components/ui/table/Table.vue`
- `frontend/src/components/ui/table/TableBody.vue`
- `frontend/src/components/ui/table/TableCaption.vue`
- `frontend/src/components/ui/table/TableCell.vue`
- `frontend/src/components/ui/table/TableEmpty.vue`
- `frontend/src/components/ui/table/TableFooter.vue`
- `frontend/src/components/ui/table/TableHead.vue`
- `frontend/src/components/ui/table/TableHeader.vue`
- `frontend/src/components/ui/table/TableRow.vue`
- `frontend/src/components/users/UserList.vue`
- `frontend/src/components/users/UserTableSkeleton.vue`
- `frontend/src/components/users/UsersConfirmationSheet.vue`
- `frontend/src/components/users/UsersDesktopTable.vue`
- `frontend/src/components/users/UsersSummaryStrip.vue`
- `frontend/src/components/users/UsersWorkspace.vue`

### LoginPage

入口：`frontend/src/pages/LoginPage.vue`

- `frontend/src/components/ui/alert/Alert.vue`
- `frontend/src/components/ui/alert/AlertDescription.vue`
- `frontend/src/components/ui/alert/AlertTitle.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/input/Input.vue`
- `frontend/src/components/ui/label/Label.vue`
- `frontend/src/components/ui/separator/Separator.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/ui/textarea/Textarea.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/layout/AuthShell.vue`
- `frontend/src/components/motion/MotionPage.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/AppTextLink.vue`
- `frontend/src/components/primitives/ErrorState.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/field/Field.vue`
- `frontend/src/components/ui/field/FieldContent.vue`
- `frontend/src/components/ui/field/FieldDescription.vue`
- `frontend/src/components/ui/field/FieldError.vue`
- `frontend/src/components/ui/field/FieldGroup.vue`
- `frontend/src/components/ui/field/FieldLabel.vue`
- `frontend/src/components/ui/field/FieldLegend.vue`
- `frontend/src/components/ui/field/FieldSeparator.vue`
- `frontend/src/components/ui/field/FieldSet.vue`
- `frontend/src/components/ui/field/FieldTitle.vue`
- `frontend/src/components/ui/input-group/InputGroup.vue`
- `frontend/src/components/ui/input-group/InputGroupAddon.vue`
- `frontend/src/components/ui/input-group/InputGroupButton.vue`
- `frontend/src/components/ui/input-group/InputGroupInput.vue`
- `frontend/src/components/ui/input-group/InputGroupText.vue`
- `frontend/src/components/ui/input-group/InputGroupTextarea.vue`

### RegisterPage

入口：`frontend/src/pages/RegisterPage.vue`

- `frontend/src/components/ui/alert/Alert.vue`
- `frontend/src/components/ui/alert/AlertDescription.vue`
- `frontend/src/components/ui/alert/AlertTitle.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/input/Input.vue`
- `frontend/src/components/ui/label/Label.vue`
- `frontend/src/components/ui/separator/Separator.vue`
- `frontend/src/components/ui/spinner/Spinner.vue`
- `frontend/src/components/ui/textarea/Textarea.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/layout/AuthShell.vue`
- `frontend/src/components/motion/MotionPage.vue`
- `frontend/src/components/primitives/AppButton.vue`
- `frontend/src/components/primitives/AppIcon.vue`
- `frontend/src/components/primitives/AppTextLink.vue`
- `frontend/src/components/primitives/ErrorState.vue`
- `frontend/src/components/ui/button/Button.vue`
- `frontend/src/components/ui/field/Field.vue`
- `frontend/src/components/ui/field/FieldContent.vue`
- `frontend/src/components/ui/field/FieldDescription.vue`
- `frontend/src/components/ui/field/FieldError.vue`
- `frontend/src/components/ui/field/FieldGroup.vue`
- `frontend/src/components/ui/field/FieldLabel.vue`
- `frontend/src/components/ui/field/FieldLegend.vue`
- `frontend/src/components/ui/field/FieldSeparator.vue`
- `frontend/src/components/ui/field/FieldSet.vue`
- `frontend/src/components/ui/field/FieldTitle.vue`
- `frontend/src/components/ui/input-group/InputGroup.vue`
- `frontend/src/components/ui/input-group/InputGroupAddon.vue`
- `frontend/src/components/ui/input-group/InputGroupButton.vue`
- `frontend/src/components/ui/input-group/InputGroupInput.vue`
- `frontend/src/components/ui/input-group/InputGroupText.vue`
- `frontend/src/components/ui/input-group/InputGroupTextarea.vue`

## 已定位的问题与处理状态

| 区域 | 根因 | 状态 |
| --- | --- | --- |
| 全局背景 | 业务页大泡泡干扰内容 | 已限定首页挂载 |
| 资源与抽取 | 重复浮层与独立卡片造成视觉重心分散 | 已归并为主列表与任务栏，待用户视觉验收 |
| 学习路径步骤 | flex 落在 AppCardLink 外层，而实际链接为 block | 已在 learning-path.css 定义内层网格 |
| 学习路径动效 | 局部上浮、脉冲、缩放与共享规则重复 | 已去除局部声明 |
| 用户管理搜索 | 局部 Input 重写焦点与边框 | 已复用 SearchField |
| 用户统计 | 不可点击统计块带 hover 阴影 | 已移除局部交互声明 |
| 账号信息 | 邮箱长文本与重复状态区 | 已处理换行并复用顶部状态徽标 |
| 登录与注册 | 提交按钮重复指定共享圆角与字重 | 已删除局部声明 |
| 节点详情 | AppButton 在模板中使用但未导入 | 已补齐共享组件导入 |
| 审核控件 | Tabs、Select、Button 重写公共尺寸与圆角 | 已删除局部参数并复用公共样式 |
| 审核响应式 | 桌面表格被旧 CSS 再次改成网格 | 已移除旧转换，手机使用 ReviewCandidateList |
| 审核状态 | 桌面和手机重复色值与徽标 | 状态复用 StatusBadge，决策色归 review.css |
| 搜索结果 | 每条结果重复独立 CTA 与局部颜色动效 | 已压缩为标题/状态/上下文/摘要，整行链接保留 |
| 课程搜索与分类 | 手写 Input 与 tab 按钮形成第二套控件 | 已复用 SearchField/Tabs，删除无消费者的局部样式 |
| 节点资源列表 | AppButton 同节点类被写成后代选择器；重复边框 | 已修正同节点选择器，资源行归 node.css |
| 节点工作区 | 多个 compat 重复修改读区布局 | 已迁回 node.css，并保留窄屏单列 |
| 认证壳层 | Tailwind、auth.css 与多轮 compat 同时定义布局和材质 | 已统一 auth.css；登录/注册共用同一壳层 |
| 顶部与侧栏菜单 | 重复重写公共菜单圆角与阴影 | 已删去局部声明，保留布局宽度 |
| 样式所有权 | 认证文件包含图谱筛选、共享弹层和上传控件样式 | 已移到 graph domain/shared primitives |
| 其他生产页面 | 需继续逐组件检查主题、断点与 compat 级联 | 审查中 |

## 验收边界

每组保留业务状态与键盘行为。执行相关 ESLint、样式 lint、Token 检查、类型检查与构建；浏览器截图由用户验收。开发专用页面不做产品重构。

## 本批级联迁移

- `compat/task-surfaces.css`：删除旧审核表格的移动网格转换。当前 `ReviewCandidateTable` 与 `ReviewCandidateList` 已以同一个 md 断点分别提供桌面/手机布局。
- `compat/05-controls-and-dashboard.css`：将审核表格尺寸、单元格、表头规则移至 `domains/review.css`。
- `compat/04-workspace-system.css`：审核表格最小宽度由 review domain 负责，不再使用 users/review 混合声明。
- 保留入口顺序，未新增 compat 覆盖或依赖。浏览器视觉与实际操作仍待用户验收。

## 课程分类已确认的范围

`CourseManagementLibrary.vue` 原有“最近访问／我创建的／收藏”分别是当前页课程截取 2 条、截取 4 条、空数组，并非真实访问历史、创建者筛选或收藏数据。本批只复用控件，不改变这些行为；用户已确认保留现状，之后另做真实数据功能。不能将当前分类描述为真实完整功能。

## 逐页当前状态（源代码审查，非浏览器验收）

| 页面 | 布局与共享控件核对 | 后续检查 |
| --- | --- | --- |
| Dashboard | 保留已接受的首页与泡泡；使用共享壳层与按钮 | quote 基础样式已迁入 Dashboard domain，主题/断点修正保留 |
| 课程管理 | 高密度列表；搜索/分类使用公共组件 | 用户已确认分类数据功能后续单独做 |
| 课程详情/资源/抽取 | 主资源列表与任务栏，共享父表面 | 空/加载/错误和权限差异待浏览器验收 |
| 审核 | 同一断点的桌面表格/手机列表；公共 Tabs/Select/Button/Badge | 真实候选与键盘操作待用户验收 |
| 图谱 | 控件复用搜索、Select、Popover、Checkbox、IconButton；画布参数保留 | 缩放/弹出面板/全屏待用户验收 |
| 搜索 | 共享搜索与状态控件，紧凑结果；图谱预览独立尺寸 | 有结果与无结果待用户验收 |
| 学习路径 | 步骤布局命中实际链接，编号与内容成一行 | 时间线/侧栏公共表面已收口；加载态使用同一布局 |
| 节点详情 | 双列读区与单列资源行；node domain 负责主要布局 | 长文/长文件名/关系列表待用户验收 |
| 账号设置 | 共享状态/主题 Tabs；长账号值可换行 | 身份/设置使用已有布局 Token 与公共卡片样式 |
| 用户管理 | 共享搜索与表格；统计块静态 | 桌面与手机列表待用户验收 |
| 登录 | 共享 AuthShell、Field、InputGroup、Button | 真实登录与错误态待用户验收 |
| 注册 | 与登录共用材质/尺寸/排版 | 校验/提交中/错误态待用户验收 |

## 共享几何与本批工程检查

- `workspace-section` 基础材质和内距归属 `primitives.css`；compat 不再定义它的基础样式。
- 工作台 spacing 覆盖值移回 `tokens/shell.css`，窄屏 root 默认值归 `tokens/domains.css`；保留原有作用域和断点。
- 学习路径加载态与内容消费 `learning-path-workspace-grid` 和同一张步骤卡的网格；账号页消费已有 profile 双列 Token。
- Dashboard quote 基础样式迁回 domain，替换等值基础间距与字级为现有 Token。
- 本批目标 ESLint、lint:styles、check:tokens、vue-tsc 与 Vite build 通过；仍有既有大 chunk 提示。
- 首轮全量 `pnpm lint` 的生成 worker、Node globals 与属性排序问题已在后续批次处理，最终全量 lint 通过（见下一节）。
- 未运行测试或浏览器；视觉及业务操作仍需用户验收。

## 全量检查与按钮来源收口

- 全量 `pnpm lint` 已通过：生成的 shader worker 排除在源码 lint 外；Node 脚本使用配置中的 Node globals，删除脚本重复声明；Vue 公共控件与开发页仅做属性排序/换行修复。
- 公共 Button 的 cva 负责基础尺寸、颜色反馈、焦点和禁用状态；AppButton 保留语义映射、加载状态与 outline tone。旧 variant 皮肤规则已删除。
- 按钮颜色过渡直接消费 `--swiss-duration-fast` 和 `--swiss-easing-default`；reduced-motion 下取消过渡，没有增加缩放/弹跳。
- 本批完整 `pnpm lint`、`lint:styles`、`check:tokens` 与 `pnpm build`（含 vue-tsc）通过；构建仍提示既有大 chunk。浏览器验证仍未进行。

## PageHeader 与状态徽标样式所有权

- `PageHeader.vue` 的实际类名为 `workspace-page-header / workspace-page-heading / workspace-copy / workspace-actions`。基础样式及工作台、手机排版现归 `shell.css`，不再由 compat 11/13/14/15 反复定义。
- 首页专属标题字号和描述排版归 `dashboard-home-layout.css`，删除旧级联中已被覆盖的 44/40/34px 标题声明，保留最终生效的桌面 38px、手机 heading Token。
- 课程管理、课程详情和图谱的标题排版差异继续保留在各自 domain；业务页面内容及动作顺序未改。
- `StatusBadge` 实际消费公共 `Badge` 并输出 `data-slot="status-badge"`；源码没有旧 `.status-badge` 类消费者。已删除 primitives/compat 中无效的类选择器皮肤与旧布局选择器，公共 Badge 继续拥有语义颜色。
- 此批是源代码级联整理；未进行浏览器计算样式和视觉验收。

## 用户管理统计与动作一致性

- `UsersSummaryStrip.vue` 原先模板写三张 workspace-section 卡片，compat 再覆盖成透明无圆角统计条。现使用 `users-summary-item`，删除不适用的卡片圆角指令，统计条几何唯一归 `domains/users.css`；767px 以下纵向排列。
- 清除 compat 04/11/15 中统计条与 users-data-table 的旧规则；共享其他域的选择器保留。
- `UsersDesktopTable` 与 `UserList` 的启用/停用动作消费 AppButton success-outline/danger-outline，取消桌面 emerald 色值和手机另一套按钮材质。桌面当前账号标识复用 StatusBadge。
- 自身账号不可操作、角色/状态事件、手机 busy 图标及列表数据逻辑保留。
- 全量 lint、lint:styles 与 check:tokens 通过；未运行测试或浏览器验收。

## 用户管理移动布局来源

- 将 compat 02/04/05/task-surfaces 中用户手机列表、桌面滚动容器与头像规则拆分归 `domains/users.css`；混合选择器的审核部分保留。
- 桌面/手机布局统一以 767px 为边界：手机隐藏完整桌面容器，使用 UserList；取消多次互相覆盖的 overflow 和 identity 对齐声明。
- 手机排版消费公共文字与 spacing Token，列表内距使用已有 mobile Token，行内距使用已有 users Token；头像缩写明确居中。
- 原 users domain 中旧 users-row/stat-grid/command-bar 等类没有 Vue 消费者，已删除其无效响应式规则。
- lint:styles、check:tokens、vue-tsc 与 Vite build 通过，仍有既有大 chunk 提示；视觉、真实状态与键盘操作未在浏览器验收。

## 共享状态与用户截图反馈（2026-09-26）

- LoadingState 复用 workspace-section 材质和已有 workspace-empty-min-height；EmptyState 同样消费该高度 Token，不再各自写死 260px。加载状态补齐 status/live 语义。
- profile domain 中旧 profile-workspace/identity-card 等响应式类没有当前 Vue 消费者，删除其失效声明；现行 profile-settings-grid 与 account-values 保留。
- 用户提供三张浅色桌面截图：资源与抽取 `codex-clipboard-431bf696-7a93-4167-be48-a438814c0470.png`、课程管理 `codex-clipboard-1c6e0922-d0bd-439b-a1c7-05c324ab24fb.png`、学习路径 `codex-clipboard-4e68f2f9-fd6e-4c1f-a55b-b1c021e77123.png`，均位于 C:/Users/USER/AppData/Local/Temp/。
- 改前截图显示：资源页主次清晰、当前截图未见重叠；课程展示占高过大，首屏课程列表不足；学习路径只有一个步骤时，右侧多层卡片形成更重的视觉重心。
- 根据截图压缩课程 hero Token 和操作栏行高，实际内容区减少 padding/gap，骨架使用相同高度；保留纸质材质、封面和所有动作。
- 学习路径右栏统一为单一 workspace-section，内部 section 以分隔线分组；减少嵌套表面，描述允许换行，骨架同步结构。
- 这三张图仅证明改前浅色桌面状态。最新调整、手机、深色、错误/加载/权限和交互仍未获得截图验收，不能报告全站视觉通过。

## 完成审计：当前可证实范围与剩余证据

当前 router 引用的 12 个生产页面均在本文组件导入清单中，未遗漏入口；该事实证明清单覆盖，不证明每个组件的实际渲染。资源/抽取/课程详情共用 CourseDetailPage，需分别验收各状态。

当前工作树在 `frontend/src/api`、`frontend/src/stores`、`frontend/src/types`、`frontend/src/router`、`frontend/package.json`、`frontend/pnpm-lock.yaml` 与 `backend` 下没有未提交差异。保护范围检查通过。已修改的 composable/renderer 包含此前工作，未据此声明全部是本轮视觉改动。

important-registry 每项 CSS 文件的登记数与源码 `!important` 出现数一致，未发现漏登记。

| 要求 | 当前证据 | 结论 |
| --- | --- | --- |
| 全生产页面 review | router 12 入口、逐页依赖闭包、源代码问题记录及修复表 | 入口覆盖已核对，渲染闭包仍需页面证据 |
| 公共控件与样式来源 | PageHeader/Button/Badge/SearchField/状态组件的消费关系，以及 domain 迁移记录 | 已修复发现的重复来源；不代表全部 compat 已迁完 |
| 排版优化 | 课程/资源/审核/图谱/搜索/学习/节点/账号/用户/认证源码与 domain 改动 | 实施有源代码证据，视觉质量未全站验收 |
| 业务边界与依赖 | 保护路径 git diff 为空；分类保留用户确认行为 | 当前工作树范围核对通过 |
| 静态工程检查 | 最终相关 ESLint、stylelint、Token 检查和 vue-tsc/Vite 输出 | 通过；保留既有大 chunk 警告 |
| 桌面/手机/浅色/深色、真实状态与操作 | 用户仅提供三页改前浅色桌面截图 | 不足；不能标记全站目标完成或 8/10 |

下一步依赖真实截图：先确认最新课程管理/学习路径改动，再评审审核/图谱/搜索，随后节点/账号/用户/认证；手机和深色逐组补充。没有这些证据时，保持待验收，不继续盲目扩展视觉改动。

## 用户授权大胆重构：第一批构图替换

用户反馈提升不足，明确授权大胆重构。此前保持区块顺序的视觉整理边界已由本次构图重做授权更新；API、状态和动作语义继续保持。

- 课程管理由“横向大型当前课程 hero + 下方列表”改为“左侧课程库 + 右侧当前课程档案”。列表先进入首屏，当前课程封面缩为档案缩略图，保留纸质 AppMaterialCard、数量、课程操作、更多菜单与四项快捷操作；毛玻璃只在公共工具条/快捷区消费现有材质。
- 当前课程展示组件沿用既有 props/emits。删除旧 featured/art/quick 样式声明，重写其 domain 排版；新的双列组成值归 tokens/domains.css。无当前课程时不保留空侧栏；1023px 以下堆叠。
- 学习路径统计信息归路线主栏，编号步骤成为连续读区，去掉路线外卡片和逐步卡片边框；右栏变为透明窄幅说明区，以分隔线建立层级。目标/编号/类型状态/链接/标记/导出保持。
- 两页加载骨架同步新的主次结构，旧课程 hero 高度 Token 因已无消费者删除。
- 本批目标 ESLint、样式 lint、Token 检查、vue-tsc 与 Vite 构建通过；无浏览器验收，不依据源代码宣布观感通过。全站后续页面仍在原目标内。
