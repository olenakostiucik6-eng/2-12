
<script setup>
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'

import AppTabbar from '../components/AppTabbar.vue'
import TaskCard from '../components/TaskCard.vue'

import { useTasksStore } from '../store/tasks'
import { useProjectsStore } from '../store/projects'

import '../css/task-components.css'
import '../css/task-list.css'
import '../css/kanban.css'

const taskStore = useTasksStore()
const projectStore = useProjectsStore()

const { tasks } = storeToRefs(taskStore)

const draggedId = ref(null)

const definitions = [
  { status: 'todo', title: 'До виконання' },
  { status: 'progress', title: 'У роботі' },
  { status: 'done', title: 'Виконано' },
]

const columns = computed(() =>
  definitions.map((column) => ({
    ...column,
    tasks: tasks.value.filter(
      (task) => task.status === column.status
    ),
  }))
)

const completed = computed(() =>
  tasks.value.filter(
    (task) => task.status === 'done'
  ).length
)

const completionPercent = computed(() =>
  tasks.value.length
    ? Math.round(completed.value / tasks.value.length * 100)
    : 0
)

function startDrag(event, id) {
  draggedId.value = id

  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', String(id))
}

function dropTask(event, status) {
  const id = Number(
    event.dataTransfer.getData('text/plain')
  )

  if (draggedId.value !== null && id === draggedId.value) {
    taskStore.setTaskStatus({ id, status })
  }

  draggedId.value = null
}
</script>

<template>
  <f7-page name="kanban" class="tf3-page">
    <f7-navbar title="Kanban-дошка" />

    <div class="tf3-container">
      <section class="tf3-hero">
        <div class="tf3-eyebrow">
          TASKFLOW / KANBAN
        </div>

        <h1>Kanban-дошка</h1>

        <p>
          Переміщуйте завдання між колонками
          або змінюйте статус безпосередньо на картці.
        </p>
      </section>

      <section class="tf5-panel tf8-summary">
        <h2>Прогрес виконання</h2>

        <div class="tf3-stat-grid">
          <div class="tf3-stat">
            <span class="tf3-stat-label">Усього</span>
            <strong>{{ tasks.length }}</strong>
          </div>

          <div class="tf3-stat">
            <span class="tf3-stat-label">Виконано</span>
            <strong>{{ completed }}</strong>
          </div>

          <div class="tf3-stat">
            <span class="tf3-stat-label">Прогрес</span>
            <strong>{{ completionPercent }}%</strong>
          </div>
        </div>

        <div class="tf8-progress">
          <div
            class="tf8-progress-fill"
            :style="{ width: completionPercent + '%' }"
          />
        </div>
      </section>

      <section class="tf8-board">
        <div
          v-for="column in columns"
          :key="column.status"
          class="tf8-column"
          :class="`tf8-column--${column.status}`"
          @dragover.prevent
          @drop.prevent="dropTask($event, column.status)"
        >
          <div class="tf8-column-header">
            <h2>{{ column.title }}</h2>
            <span>{{ column.tasks.length }}</span>
          </div>

          <div
            v-for="task in column.tasks"
            :key="task.id"
            class="tf8-task"
            draggable="true"
            @dragstart="startDrag($event, task.id)"
            @dragend="draggedId = null"
          >
            <TaskCard
              :task="task"
              :project-title="projectStore.projectTitle(task.projectId)"
              :show-management-actions="false"
              @status-change="taskStore.setTaskStatus"
              @priority-change="taskStore.setTaskPriority"
            />
          </div>

          <div
            v-if="!column.tasks.length"
            class="tf8-empty"
          >
            Немає завдань
          </div>
        </div>
      </section>
    </div>

    <AppTabbar active="kanban" />
  </f7-page>
</template>
