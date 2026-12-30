type Dateish = { createdAt: Date; updatedAt: Date }

export const iso = (d: Date | null | undefined) => d?.toISOString() ?? null

export function withDates<T extends Dateish>(row: T) {
  return { ...row, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() }
}

export function film(row: any) {
  return {
    ...withDates(row),
    credits: row.credits ?? [],
    publishedAt: iso(row.publishedAt),
  }
}

export function service(row: any) {
  return { ...withDates(row), priceFrom: row.priceFrom != null ? Number(row.priceFrom) : null }
}

export const testimonial = withDates
export const inquiry = withDates

export function settings(row: any) {
  return { ...row, updatedAt: row.updatedAt.toISOString() }
}

export function user(u: any) {
  return {
    id: u.id, name: u.name, email: u.email, role: u.role, isActive: u.isActive,
    bio: u.bio ?? null, headshot: u.headshot ?? null, skills: u.skills ?? [],
    location: u.location ?? null, instagramUrl: u.instagramUrl ?? null,
    facebookUrl: u.facebookUrl ?? null, youtubeUrl: u.youtubeUrl ?? null, xUrl: u.xUrl ?? null,
    createdAt: iso(u.createdAt), updatedAt: iso(u.updatedAt),
  }
}
