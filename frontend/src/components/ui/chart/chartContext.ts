import type { Ref } from "vue"
import { createContext } from "reka-ui"
import type { ChartConfig } from "./chartConfig"

interface ChartContextProps {
  id: string
  config: Ref<ChartConfig>
}

export const [useChart, provideChartContext] = createContext<ChartContextProps>("Chart")
