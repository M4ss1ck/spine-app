'use server'

import { getPayload } from 'payload'
import config from '@payload-config'
import { cookies } from 'next/headers'

export interface AuthUser {
  id: number
  email: string
  name?: string | null
  roles?: ('admin' | 'user')[] | null
}

export interface AuthResult {
  success: boolean
  user?: AuthUser
  error?: string
}

/**
 * Login with email and password
 * Sets the payload-token cookie on success
 */
export async function login(email: string, password: string): Promise<AuthResult> {
  const payload = await getPayload({ config })

  try {
    const result = await payload.login({
      collection: 'users',
      data: { email, password },
    })

    if (!result.token || !result.user) {
      return { success: false, error: 'Invalid credentials' }
    }

    // Set the auth cookie
    const cookieStore = await cookies()
    cookieStore.set('payload-token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      // Token expires in 2 weeks by default in Payload
      maxAge: 60 * 60 * 24 * 14,
    })

    return {
      success: true,
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
        roles: result.user.roles,
      },
    }
  } catch (error) {
    console.error('Login error:', error)
    return { success: false, error: 'Invalid email or password' }
  }
}

/**
 * Logout the current user
 * Clears the payload-token cookie
 */
export async function logout(): Promise<{ success: boolean }> {
  const cookieStore = await cookies()
  cookieStore.delete('payload-token')
  return { success: true }
}

/**
 * Get the currently authenticated user
 * Returns null if not authenticated
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const payload = await getPayload({ config })
  const cookieStore = await cookies()
  const token = cookieStore.get('payload-token')?.value

  if (!token) {
    return null
  }

  try {
    const { user } = await payload.auth({
      headers: new Headers({ Authorization: `JWT ${token}` }),
    })

    if (!user) {
      return null
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      roles: user.roles,
    }
  } catch (error) {
    console.error('Auth check error:', error)
    return null
  }
}
