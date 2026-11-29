import { openDB } from 'idb'

const dbPromise = openDB('job-tracker', 1, {
  upgrade(db) {
    db.createObjectStore('jobs', { keyPath: 'id' })
  },
})

export const getJobs = async () => (await dbPromise).getAll('jobs')
export const saveJob = async (job) => (await dbPromise).put('jobs', job)
export const deleteJob = async (id) => (await dbPromise).delete('jobs', id)

export async function replaceAll(jobs) {
  const tx = (await dbPromise).transaction('jobs', 'readwrite')
  await tx.store.clear()
  await Promise.all(jobs.map((j) => tx.store.put(j)))
  await tx.done
}
