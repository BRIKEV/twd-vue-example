<script setup lang="ts">
import { ref } from 'vue'

const MAX_TAGS = 5

const tags = defineModel<string[]>({ required: true })
const props = defineProps<{ id: string }>()

const draft = ref('')
const message = ref('')

const addTag = () => {
  const tag = draft.value.trim().toLowerCase()
  message.value = ''
  if (!tag) {
    return
  }
  if (tags.value.includes(tag)) {
    message.value = `"${tag}" is already on the list.`
    return
  }
  if (tags.value.length >= MAX_TAGS) {
    message.value = `Use up to ${MAX_TAGS} tags.`
    return
  }
  tags.value = [...tags.value, tag]
  draft.value = ''
}

const removeTag = (tag: string) => {
  message.value = ''
  tags.value = tags.value.filter((current) => current !== tag)
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.isComposing) {
    return
  }
  if (event.key === 'Enter' || event.key === ',') {
    event.preventDefault()
    addTag()
  } else if (event.key === 'Backspace' && !draft.value) {
    tags.value = tags.value.slice(0, -1)
  } else if (event.key === 'Escape' && draft.value) {
    // Clears the half-written tag first, instead of closing the dialog.
    event.stopPropagation()
    draft.value = ''
    message.value = ''
  }
}
</script>

<template>
  <div>
    <div
      class="flex flex-wrap items-center gap-2 rounded-lg border border-line-strong px-2 py-1.5 transition focus-within:border-brand-dark focus-within:ring-2 focus-within:ring-brand/40"
    >
      <span
        v-for="tag in tags"
        :key="tag"
        class="inline-flex items-center gap-1 rounded-md bg-brand/15 py-0.5 pr-1 pl-2 text-sm font-medium text-brand-darker"
      >
        {{ tag }}
        <button
          type="button"
          class="size-5 cursor-pointer rounded leading-none hover:bg-brand/30"
          :aria-label="`Remove tag ${tag}`"
          @click="removeTag(tag)"
        >
          &times;
        </button>
      </span>
      <input
        :id="props.id"
        v-model="draft"
        type="text"
        class="min-w-32 flex-1 px-1 py-0.5 outline-none"
        placeholder="Add a tag and press Enter"
        :aria-describedby="`${props.id}-message`"
        @keydown="onKeydown"
        @blur="addTag"
      />
    </div>
    <p :id="`${props.id}-message`" role="status" class="field-error">{{ message }}</p>
  </div>
</template>
