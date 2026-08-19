<template>
  <RouterView v-slot="{ Component, route }">
    <Transition
      name="page-fade"
      mode="out-in"
      :duration="150"
    >
      <component
        :is="Component"
        :key="route.path"
      />
    </Transition>
  </RouterView>
</template>

<style>
.page-fade-enter-active {
  transition: opacity 0.15s cubic-bezier(0.16, 1, 0.3, 1);
}
.page-fade-leave-active {
  transition: opacity 0.08s cubic-bezier(0.16, 1, 0.3, 1);
}
.page-fade-enter-from,
.page-fade-leave-to {
  opacity: 0;
}
</style>
