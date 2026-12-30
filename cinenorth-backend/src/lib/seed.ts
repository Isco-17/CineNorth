import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { prisma } from './prisma'

async function seed() {
  console.log('Seeding database...')

  // Admin user
  const adminPassword = process.env.SEED_ADMIN_PASSWORD
  if (!adminPassword || adminPassword.length < 12) {
    throw new Error('Set SEED_ADMIN_PASSWORD (at least 12 characters) before seeding')
  }
  const adminHash = await bcrypt.hash(adminPassword, 12)
  const admin = await prisma.user.upsert({
    where: { email: 'owner@cinenorth.ug' },
    update: {},
    create: { name: 'Filmmaker Owner', email: 'owner@cinenorth.ug', passwordHash: adminHash, role: 'admin' },
  })

  // Site settings
  await prisma.siteSettings.upsert({
    where: { id: 'settings-1' },
    update: {},
    create: {
      id: 'settings-1',
      siteName: 'CineNorth',
      tagline: 'Award-winning action cinema from Northern Uganda',
      aboutBio: 'CineNorth is the creative home of a NUFA award-winning action filmmaker delivering bold, authentic stories from Northern Uganda to the world.',
      whatsappNumber: '+256700000000',
      phone: '+256700000000',
      email: 'hello@cinenorth.ug',
      location: 'Gulu, Northern Uganda',
    },
  })

  // Services
  const services = [
    { name: 'Action Film Production', slug: 'action-film-production', description: 'End-to-end production of high-energy films and brand stories.', priceFrom: 3500000, priceUnit: 'project', currency: 'UGX', sortOrder: 1 },
    { name: 'Cinematography & Directing', slug: 'cinematography-and-directing', description: 'Cinematic camera work, visual storytelling and direction.', priceFrom: 1200000, priceUnit: 'day', currency: 'UGX', sortOrder: 2 },
    { name: 'Editing & Color Grading', slug: 'editing-and-color-grading', description: 'Story-focused editing, sound sync and cinematic color grading.', priceFrom: 600000, priceUnit: 'project', currency: 'UGX', sortOrder: 3 },
  ]
  for (const s of services) {
    await prisma.service.upsert({
      where: { slug: s.slug },
      update: {},
      create: { ...s, createdBy: admin.id, isActive: true },
    })
  }

  // Testimonials
  await prisma.testimonial.upsert({
    where: { id: 'testimonial-1' },
    update: {},
    create: { id: 'testimonial-1', createdBy: admin.id, clientName: 'Okot Brian', clientRole: 'Producer, Kampala', quote: 'The action sequences were choreographed and shot with incredible precision.', isPublished: true, sortOrder: 1 },
  })

  console.log('Seed complete.')
  await prisma.$disconnect()
}

seed().catch((e) => { console.error(e); process.exit(1) })
