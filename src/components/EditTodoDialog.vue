<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef } from 'vue'
import { PRIORITIES, updateTodo, type Todo, type UpdateTodo } from '../api/todos'
import TagInput from './TagInput.vue'

const MAX_TITLE = 60

const props = defineProps<{ todo: Todo }>()
const emit = defineEmits<{ close: []; saved: [todo: Todo] }>()

const toForm = (todo: Todo): UpdateTodo => ({
  title: todo.title,
  description: todo.description,
  date: todo.date,
  priority: todo.priority ?? 'medium',
  tags: [...(todo.tags ?? [])],
})

const initial = JSON.stringify(toForm(props.todo))
const form = reactive(toForm(props.todo))
const isDirty = computed(() => JSON.stringify(form) !== initial)

const errors = computed(() => {
  const title = form.title.trim()
  return {
    title: !title
      ? 'Enter a title.'
      : title.length > MAX_TITLE
        ? `Use ${MAX_TITLE} characters or fewer.`
        : '',
    description: form.description.trim() ? '' : 'Enter a description.',
    date: form.date ? '' : 'Choose a date.',
  }
})
const isValid = computed(() => Object.values(errors.value).every((error) => !error))

const isSaving = ref(false)
const saveFailed = ref(false)
const confirmingDiscard = ref(false)

const panel = useTemplateRef<HTMLElement>('panel')
const titleInput = useTemplateRef<HTMLInputElement>('titleInput')
const keepEditingButton = useTemplateRef<HTMLButtonElement>('keepEditingButton')
const opener = document.activeElement

onMounted(() => titleInput.value?.focus())
onBeforeUnmount(() => {
  if (opener instanceof HTMLElement) {
    opener.focus()
  }
})

const requestClose = async () => {
  if (isSaving.value) {
    return
  }
  if (!isDirty.value) {
    emit('close')
    return
  }
  confirmingDiscard.value = true
  await nextTick()
  keepEditingButton.value?.focus()
}

const keepEditing = () => {
  confirmingDiscard.value = false
  titleInput.value?.focus()
}

const save = async () => {
  if (!isDirty.value || !isValid.value || isSaving.value) {
    return
  }

  isSaving.value = true
  saveFailed.value = false
  try {
    const saved = await updateTodo(props.todo.id, {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
    })
    emit('saved', saved)
  } catch (error) {
    console.error('Failed to update todo:', error)
    saveFailed.value = true
  } finally {
    isSaving.value = false
  }
}

// Keeps Tab inside the dialog while it is open.
const trapFocus = (event: KeyboardEvent) => {
  const focusable = panel.value?.querySelectorAll<HTMLElement>(
    'input, textarea, button:not(:disabled)',
  )
  const first = focusable?.[0]
  const last = focusable?.[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-50 flex overflow-y-auto bg-ink/50 p-4 font-sans text-ink"
      @mousedown.self="requestClose"
      @keydown.esc="requestClose"
      @keydown.tab="trapFocus"
    >
      <div
        ref="panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-todo-heading"
        tabindex="-1"
        class="m-auto w-full max-w-xl rounded-xl bg-white p-6 shadow-2xl outline-none"
      >
        <h2 id="edit-todo-heading" class="text-xl font-semibold">Edit todo</h2>

        <form class="mt-4 space-y-2" novalidate @submit.prevent="save">
          <div>
            <div class="flex items-baseline justify-between">
              <label for="edit-title" class="field-label">Title</label>
              <span
                class="text-sm"
                :class="form.title.trim().length > MAX_TITLE ? 'text-danger' : 'text-ink-muted'"
              >
                {{ form.title.trim().length }} / {{ MAX_TITLE }}
              </span>
            </div>
            <input
              id="edit-title"
              ref="titleInput"
              v-model="form.title"
              type="text"
              class="field-input"
              :aria-invalid="!!errors.title"
              aria-describedby="edit-title-error"
            />
            <p id="edit-title-error" class="field-error">{{ errors.title }}</p>
          </div>

          <div>
            <label for="edit-description" class="field-label">Description</label>
            <textarea
              id="edit-description"
              v-model="form.description"
              rows="2"
              class="field-input block"
              :aria-invalid="!!errors.description"
              aria-describedby="edit-description-error"
            ></textarea>
            <p id="edit-description-error" class="field-error">{{ errors.description }}</p>
          </div>

          <div class="grid gap-x-4 gap-y-2 sm:grid-cols-2">
            <div>
              <label for="edit-date" class="field-label">Date</label>
              <input
                id="edit-date"
                v-model="form.date"
                type="date"
                class="field-input"
                :aria-invalid="!!errors.date"
                aria-describedby="edit-date-error"
              />
              <p id="edit-date-error" class="field-error">{{ errors.date }}</p>
            </div>

            <fieldset>
              <legend class="field-label">Priority</legend>
              <div class="grid grid-cols-3 gap-1 rounded-lg bg-mute p-1">
                <label
                  v-for="priority in PRIORITIES"
                  :key="priority"
                  class="cursor-pointer rounded-md py-1.5 text-center text-sm font-medium capitalize transition has-checked:bg-white has-checked:text-brand-darker has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-brand-dark"
                >
                  <input v-model="form.priority" type="radio" :value="priority" class="sr-only" />
                  {{ priority }}
                </label>
              </div>
            </fieldset>
          </div>

          <div>
            <label for="edit-tags" class="field-label">Tags</label>
            <TagInput id="edit-tags" v-model="form.tags" />
          </div>

          <p v-if="saveFailed" role="alert" class="alert">
            The changes could not be saved. Nothing was lost: try again.
          </p>

          <div class="flex min-h-10 flex-wrap items-center justify-end gap-3 pt-2">
            <template v-if="confirmingDiscard">
              <p role="alert" class="mr-auto font-medium">Discard your changes?</p>
              <button
                ref="keepEditingButton"
                type="button"
                class="btn bg-mute hover:bg-line"
                @click="keepEditing"
              >
                Keep editing
              </button>
              <button type="button" class="btn btn-danger" @click="emit('close')">Discard</button>
            </template>
            <template v-else>
              <p v-if="isDirty" class="mr-auto text-sm text-ink-muted">Unsaved changes</p>
              <button type="button" class="btn bg-mute hover:bg-line" @click="requestClose">
                Cancel
              </button>
              <button
                type="submit"
                class="btn btn-primary"
                :disabled="!isDirty || !isValid || isSaving"
              >
                {{ isSaving ? 'Saving...' : 'Save changes' }}
              </button>
            </template>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
