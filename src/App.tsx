/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Check, Circle, Pencil, Plus, Trash2, X, AlertCircle, CheckSquare } from 'lucide-react';

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
}

type FilterStatus = 'all' | 'pending' | 'completed';

const STORAGE_KEY = 'tasklist_tasks_v1';

function loadTasksFromStorage(): Task[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Task =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Task).id === 'string' &&
        typeof (item as Task).text === 'string' &&
        typeof (item as Task).completed === 'boolean' &&
        typeof (item as Task).createdAt === 'number'
    );
  } catch {
    return [];
  }
}

function createTaskId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `task_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function formatTaskTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasksFromStorage());
  const [newTaskText, setNewTaskText] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterStatus>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const addInputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage quota or private mode errors cleanly
    }
  }, [tasks]);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      const length = editInputRef.current.value.length;
      editInputRef.current.setSelectionRange(length, length);
    }
  }, [editingId]);

  const totalCount = tasks.length;
  const completedCount = tasks.filter((task) => task.completed).length;
  const pendingCount = totalCount - completedCount;

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'pending') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true;
  });

  function handleAddTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) {
      setAddError('Please enter a task description before adding.');
      addInputRef.current?.focus();
      return;
    }

    const nextTask: Task = {
      id: createTaskId(),
      text: trimmed,
      completed: false,
      createdAt: Date.now(),
    };

    setTasks((prev) => [nextTask, ...prev]);
    setNewTaskText('');
    setAddError(null);
    if (filter === 'completed') {
      setFilter('all');
    }
  }

  function handleToggleTask(id: string) {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  }

  function handleStartEdit(task: Task) {
    setEditingId(task.id);
    setEditingText(task.text);
    setEditError(null);
  }

  function handleCancelEdit() {
    setEditingId(null);
    setEditingText('');
    setEditError(null);
  }

  function handleSaveEdit(id: string) {
    const trimmed = editingText.trim();
    if (!trimmed) {
      setEditError('Task description cannot be empty.');
      editInputRef.current?.focus();
      return;
    }

    setTasks((prev) =>
      prev.map((task) => (task.id === id ? { ...task, text: trimmed } : task))
    );
    setEditingId(null);
    setEditingText('');
    setEditError(null);
  }

  function handleDeleteTask(id: string) {
    setTasks((prev) => prev.filter((task) => task.id !== id));
    if (editingId === id) {
      handleCancelEdit();
    }
  }

  function handleClearCompleted() {
    setTasks((prev) => prev.filter((task) => !task.completed));
    if (editingId) {
      const stillExists = tasks.some((t) => t.id === editingId && !t.completed);
      if (!stillExists) {
        handleCancelEdit();
      }
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 rounded"
          >
            <CheckSquare className="w-5 h-5 text-blue-600" aria-hidden="true" />
            <span>Tasklist</span>
          </a>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline-block text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
              {pendingCount} pending · {completedCount} completed
            </span>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={handleClearCompleted}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
              >
                Clear completed
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Daily Tasks
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-slate-600">
            Add, update, and track your tasks. Changes are saved automatically in your browser.
          </p>
        </div>

        {/* Single-Elevation Workspace Surface */}
        <section
          aria-label="To-Do List Workspace"
          className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden"
        >
          {/* Create Task Form */}
          <div className="p-4 sm:p-6 border-b border-slate-200">
            <form onSubmit={handleAddTask} noValidate>
              <label htmlFor="new-task-input" className="sr-only">
                New task description
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="new-task-input"
                  ref={addInputRef}
                  type="text"
                  value={newTaskText}
                  onChange={(e) => {
                    setNewTaskText(e.target.value);
                    if (addError && e.target.value.trim()) {
                      setAddError(null);
                    }
                  }}
                  placeholder="What needs to be done?"
                  aria-invalid={addError ? 'true' : 'false'}
                  aria-describedby={addError ? 'new-task-error' : undefined}
                  className={`flex-1 min-h-[44px] px-4 py-2.5 text-sm sm:text-base bg-slate-50 border rounded-lg text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 ${
                    addError
                      ? 'border-red-500 focus:ring-red-500/20 focus:border-red-600'
                      : 'border-slate-200 focus:ring-blue-600/20 focus:border-blue-600'
                  }`}
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
              {addError && (
                <div
                  id="new-task-error"
                  role="alert"
                  className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{addError}</span>
                </div>
              )}
            </form>
          </div>

          {/* Filter & Summary Bar */}
          <div className="px-4 sm:px-6 py-3.5 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Filter tasks by status"
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
            >
              {(
                [
                  { key: 'all', label: 'All', count: totalCount },
                  { key: 'pending', label: 'Pending', count: pendingCount },
                  { key: 'completed', label: 'Completed', count: completedCount },
                ] as const
              ).map((tab) => {
                const isActive = filter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilter(tab.key)}
                    className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="ml-1.5 font-mono tabular-nums text-slate-500">
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-slate-500 font-mono tabular-nums">
              <span>{totalCount} total</span>
              <span aria-hidden="true"> · </span>
              <span>{pendingCount} pending</span>
              <span aria-hidden="true"> · </span>
              <span>{completedCount} completed</span>
            </div>
          </div>

          {/* Task List */}
          {filteredTasks.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-base font-semibold text-slate-900">
                {totalCount === 0
                  ? 'No tasks yet'
                  : filter === 'pending'
                    ? 'No pending tasks'
                    : 'No completed tasks'}
              </p>
              <p className="mt-1.5 text-sm text-slate-500 max-w-sm mx-auto">
                {totalCount === 0
                  ? 'Type a task in the input box above and press Add to get started.'
                  : filter === 'pending'
                    ? 'All of your current tasks have been marked as completed.'
                    : 'Check off a task from your list to see it appear here.'}
              </p>
              {totalCount > 0 && filter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="mt-5 px-4 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  View all tasks
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200" aria-label="Task list">
              {filteredTasks.map((task) => {
                const isEditing = editingId === task.id;

                return (
                  <li
                    key={task.id}
                    className={`px-4 sm:px-6 py-3.5 transition-colors duration-150 ${
                      task.completed ? 'bg-slate-50/50' : 'bg-white hover:bg-slate-50/70'
                    }`}
                  >
                    {isEditing ? (
                      <div className="space-y-2">
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                          <label htmlFor={`edit-task-${task.id}`} className="sr-only">
                            Edit task description
                          </label>
                          <input
                            id={`edit-task-${task.id}`}
                            ref={editInputRef}
                            type="text"
                            value={editingText}
                            onChange={(e) => {
                              setEditingText(e.target.value);
                              if (editError && e.target.value.trim()) {
                                setEditError(null);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveEdit(task.id);
                              } else if (e.key === 'Escape') {
                                e.preventDefault();
                                handleCancelEdit();
                              }
                            }}
                            aria-invalid={editError ? 'true' : 'false'}
                            aria-describedby={editError ? `edit-error-${task.id}` : undefined}
                            className={`flex-1 min-h-[42px] px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 ${
                              editError
                                ? 'border-red-500 focus:ring-red-500/20 focus:border-red-600'
                                : 'border-slate-300 focus:ring-blue-600/20 focus:border-blue-600'
                            }`}
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(task.id)}
                              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEdit}
                              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Cancel</span>
                            </button>
                          </div>
                        </div>
                        {editError && (
                          <div
                            id={`edit-error-${task.id}`}
                            role="alert"
                            className="flex items-center gap-1.5 text-xs font-medium text-red-600"
                          >
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{editError}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-start sm:items-center justify-between gap-3 sm:gap-4">
                        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                          <label className="relative flex items-center justify-center min-w-[44px] min-h-[44px] -ml-2.5 cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              checked={task.completed}
                              onChange={() => handleToggleTask(task.id)}
                              aria-label={`Mark "${task.text}" as ${
                                task.completed ? 'pending' : 'completed'
                              }`}
                              className="peer sr-only"
                            />
                            <span
                              aria-hidden="true"
                              className={`w-5 h-5 rounded border flex items-center justify-center transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 ${
                                task.completed
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'bg-white border-slate-300 text-transparent hover:border-slate-400'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            </span>
                          </label>

                          <div className="min-w-0 flex-1 py-1">
                            <p
                              onDoubleClick={() => handleStartEdit(task)}
                              title="Double-click to edit"
                              className={`text-sm sm:text-base leading-snug break-words transition-colors duration-150 ${
                                task.completed
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-900 font-medium'
                              }`}
                            >
                              {task.text}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                              <span
                                className={`inline-flex items-center gap-1 font-medium ${
                                  task.completed ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {task.completed ? (
                                  <Check className="w-3 h-3" aria-hidden="true" />
                                ) : (
                                  <Circle className="w-2.5 h-2.5" aria-hidden="true" />
                                )}
                                <span>{task.completed ? 'Completed' : 'Pending'}</span>
                              </span>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-slate-500 font-mono tabular-nums">
                                {formatTaskTime(task.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(task)}
                            aria-label={`Edit "${task.text}"`}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            aria-label={`Delete "${task.text}"`}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-3 py-1.5 text-xs font-medium text-red-600 bg-white border border-slate-200 rounded-lg hover:bg-red-50 hover:border-red-200 hover:text-red-700 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Delete</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
