<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { fetchTodos, createTodo, deleteTodo, type Todo } from '../api/todos'

const todos = ref<Todo[]>([])
const isLoading = ref(true)
const loadFailed = ref(false)
const actionError = ref('')

const newTodo = ref({
  title: '',
  description: '',
  date: '',
})

onMounted(async () => {
  await loadTodos()
})

const loadTodos = async () => {
  isLoading.value = true
  loadFailed.value = false
  try {
    todos.value = await fetchTodos()
  } catch (error) {
    console.error('Failed to load todos:', error)
    loadFailed.value = true
  } finally {
    isLoading.value = false
  }
}

const handleCreateTodo = async () => {
  if (!newTodo.value.title || !newTodo.value.description || !newTodo.value.date) {
    return
  }

  actionError.value = ''
  try {
    await createTodo({
      title: newTodo.value.title,
      description: newTodo.value.description,
      date: newTodo.value.date,
    })
    newTodo.value = {
      title: '',
      description: '',
      date: '',
    }
    await loadTodos()
  } catch (error) {
    console.error('Failed to create todo:', error)
    actionError.value = 'The todo could not be created. Try again.'
  }
}

const handleDeleteTodo = async (id: string) => {
  actionError.value = ''
  try {
    await deleteTodo(id)
    await loadTodos()
  } catch (error) {
    console.error('Failed to delete todo:', error)
    actionError.value = 'The todo could not be deleted. Try again.'
  }
}
</script>

<template>
  <h1 class="text-4xl font-bold tracking-tight">My Todos</h1>

  <p v-if="actionError" role="alert" class="alert mt-6">{{ actionError }}</p>

  <div class="mt-8 grid items-start gap-8 lg:grid-cols-[20rem_1fr]">
    <section class="rounded-xl bg-soft p-6">
      <h2 class="mb-4 text-xl font-semibold">Create a New Todo</h2>
      <form class="space-y-4" @submit.prevent="handleCreateTodo">
        <div>
          <label for="title" class="field-label">Title</label>
          <input
            id="title"
            v-model="newTodo.title"
            type="text"
            class="field-input"
            placeholder="Enter todo title"
          />
        </div>

        <div>
          <label for="description" class="field-label">Description</label>
          <textarea
            id="description"
            v-model="newTodo.description"
            class="field-input"
            placeholder="Enter todo description"
            rows="3"
          ></textarea>
        </div>

        <div>
          <label for="date" class="field-label">Date</label>
          <input id="date" v-model="newTodo.date" type="date" class="field-input" />
        </div>

        <button type="submit" class="btn btn-primary w-full">Create Todo</button>
      </form>
    </section>

    <section>
      <h2 class="mb-4 text-xl font-semibold">Todo Items</h2>

      <p v-if="isLoading" class="card text-center text-ink-muted">Loading todos...</p>

      <div v-else-if="loadFailed" role="alert" class="alert flex items-center justify-between gap-4">
        <span>The todos could not be loaded.</span>
        <button type="button" class="btn btn-danger" @click="loadTodos">Retry</button>
      </div>

      <p v-else-if="todos.length === 0" class="card text-center text-ink-muted">
        No todos yet. Create your first one!
      </p>

      <ul v-else class="space-y-4">
        <li v-for="todo in todos" :key="todo.id" class="card transition hover:border-brand">
          <div class="flex items-start justify-between gap-4">
            <h3 class="text-lg font-semibold">{{ todo.title }}</h3>
            <button type="button" class="btn btn-danger -my-1" @click="handleDeleteTodo(todo.id)">
              Delete
            </button>
          </div>
          <p class="mt-2 text-ink-muted">{{ todo.description }}</p>
          <p class="mt-3 text-sm text-ink-muted">Date: {{ todo.date }}</p>
        </li>
      </ul>
    </section>
  </div>
</template>
