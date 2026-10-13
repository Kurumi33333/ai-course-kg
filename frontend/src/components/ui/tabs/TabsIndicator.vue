<script lang="ts">
import type { HTMLAttributes, PropType } from 'vue'
import type { MotionValue } from 'motion-v'
import { computed, defineComponent, h } from 'vue'
import { motion, useTransform } from 'motion-v'
import { cn } from '@/lib/utils'
import TabsActiveLabelCell from './TabsActiveLabelCell.vue'
import type { TabsLabelEntry, TabsLabelSlot } from './tabs-label-registry'

export default defineComponent({
  name: 'TabsIndicator',
  props: {
    edgeLeft: { type: Object as PropType<MotionValue<number>>, required: true },
    edgeRight: { type: Object as PropType<MotionValue<number>>, required: true },
    innerWidth: { type: Object as PropType<MotionValue<number>>, required: true },
    slots: { type: Array as PropType<TabsLabelSlot[]>, required: true },
    labels: { type: Array as PropType<TabsLabelEntry[]>, required: true },
    visible: { type: Boolean, required: true },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
  },
  setup(props) {
    const clipPath = useTransform(
      [props.edgeLeft, props.edgeRight, props.innerWidth] as MotionValue<number>[],
      ([left = 0, right = 0, width = 0]: number[]) =>
        `inset(0 ${Math.max(0, width - right)}px 0 ${Math.max(0, left)}px round var(--kg-radius-indicator))`,
    )

    const labelsByValue = computed(() => new Map(props.labels.map(label => [label.valueKey, label])))
    const orderedLabels = computed(() => props.slots.flatMap((slot) => {
      const label = labelsByValue.value.get(slot.valueKey)
      return label ? [{ label, slot }] : []
    }))

    return () => {
      if (!props.visible) return null

      return h(motion.div, {
        'data-slot': 'tabs-indicator',
        'aria-hidden': 'true',
        class: cn('workspace-tabs-indicator pointer-events-none', props.class),
        style: { clipPath },
      }, () => orderedLabels.value.map(({ label, slot }) => h(TabsActiveLabelCell, {
        key: label.valueKey,
        item: label,
        slot,
      })))
    }
  },
})
</script>
