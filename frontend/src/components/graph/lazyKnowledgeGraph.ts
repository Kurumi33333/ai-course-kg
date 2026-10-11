import { defineAsyncComponent } from 'vue'
import GraphLoadError from './GraphLoadError.vue'
import GraphLoadingState from './GraphLoadingState.vue'

export const LazyKnowledgeGraph = defineAsyncComponent({
  loader: () => import('./KnowledgeGraph.vue'),
  loadingComponent: GraphLoadingState,
  errorComponent: GraphLoadError,
  delay: 0,
  timeout: 30_000,
  onError(_error, retry, fail, attempts) {
    if (attempts < 2) retry()
    else fail()
  },
})
