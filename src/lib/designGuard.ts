export const designGuard: {
  dirty: boolean
  save: (() => void) | null
  label: string
} = {
  dirty: false,
  save: null,
  label: '',
}

export function setDesignGuard(dirty: boolean, save: (() => void) | null, label = '') {
  designGuard.dirty = dirty
  designGuard.save = save
  designGuard.label = label
}

export function clearDesignGuard() {
  designGuard.dirty = false
  designGuard.save = null
  designGuard.label = ''
}
