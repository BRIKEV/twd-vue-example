import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3001/api',
});

export const PRIORITIES = ['low', 'medium', 'high'] as const;

export type Priority = (typeof PRIORITIES)[number];

export interface Todo {
  id: string;
  title: string;
  description: string;
  date: string;
  priority?: Priority;
  tags?: string[];
}

interface NewTodo {
  title: string;
  description: string;
  date: string;
}

export type UpdateTodo = Required<Omit<Todo, 'id'>>;

export const fetchTodos = async () => {
  const response = await api.get<Todo[]>('/todos');
  return response.data;
};

export const createTodo = async (todo: NewTodo) => {
  const response = await api.post<Todo>('/todos', todo);
  return response.data;
};

export const updateTodo = async (id: string, todo: UpdateTodo) => {
  const response = await api.patch<Todo>(`/todos/${id}`, todo);
  return response.data;
};

export const deleteTodo = async (id: string) => {
  await api.delete(`/todos/${id}`);
};

