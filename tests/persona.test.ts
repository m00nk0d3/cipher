import { describe, expect, it } from 'vitest'
import { persona } from '../src/persona/persona'

describe('persona', () => {
  it('is defined', () => {
    expect(persona).toBeDefined()
  })

  it('describes a local assistant', () => {
    expect(persona.informal).toContain('local personal assistant')
  })
})
