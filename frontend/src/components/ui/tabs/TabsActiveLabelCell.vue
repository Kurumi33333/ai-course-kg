<script lang="ts">
import type { PropType, VNode } from 'vue'
import { cloneVNode, defineComponent, h, isVNode } from 'vue'
import type { TabsLabelEntry, TabsLabelSlot } from './tabs-label-registry'
import { cn } from '@/lib/utils'

function makeInert(node: VNode): VNode {
  const clone = cloneVNode(node)
  clone.ref = null
  const props = { ...(clone.props ?? {}) }
  delete props.id
  delete props.tabindex
  delete props.autofocus
  for (const key of Object.keys(props)) {
    if (/^on[A-Z]/.test(key)) delete props[key]
  }
  clone.props = props

  if (Array.isArray(clone.children)) {
    clone.children = clone.children.map((child) => {
      if (isVNode(child)) return makeInert(child)
      return child
    })
  }

  return clone
}

export default defineComponent({
  name: 'TabsActiveLabelCell',
  props: {
    item: { type: Object as PropType<TabsLabelEntry>, required: true },
    slot: { type: Object as PropType<TabsLabelSlot>, required: true },
  },
  setup(props) {
    return () => {
      const children = props.item.renderLabel().map((node) => (isVNode(node) ? makeInert(node) : node))
      return h('span', {
        class: cn('workspace-tabs-active-label', props.item.className),
        style: [props.item.style, {
          position: 'absolute',
          top: `${props.slot.top}px`,
          left: `${props.slot.left}px`,
          width: `${props.slot.width}px`,
          height: `${props.slot.height}px`,
        }],
      }, children)
    }
  },
})
</script>
