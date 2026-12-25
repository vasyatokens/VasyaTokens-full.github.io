import {sqliteTable, integer, text, primaryKey, index} from 'drizzle-orm/sqlite-core'

export const events = sqliteTable('events',{
  id: text().primaryKey(), title:text().notNull(), category:text().notNull(),
  deadline:integer().notNull(), options:text().notNull(), rules:text().notNull(),
  image:integer().notNull(), created:integer().notNull(), result:integer(), resolved:integer()
})
export const bets = sqliteTable('bets',{
  user:text().notNull(), event:text().notNull().references(()=>events.id),
  choice:integer().notNull(), stake:integer().notNull(), payout:integer().notNull(),
  created:integer().notNull()
},t=>[primaryKey({columns:[t.user,t.event]}),index('bets_event').on(t.event)])
export const saved = sqliteTable('saved',{
  user:text().notNull(), event:text().notNull().references(()=>events.id)
},t=>[primaryKey({columns:[t.user,t.event]})])
export const attempts = sqliteTable('attempts',{
  user:text().primaryKey(), start:integer().notNull(), count:integer().notNull()
})

export const rewards = sqliteTable('rewards',{
  user:text().notNull(), source:text().notNull(), amount:integer().notNull(), created:integer().notNull()
},t=>[primaryKey({columns:[t.user,t.source]})])

export const rounds = sqliteTable('rounds',{
  user:text().notNull(), game:text().notNull(), id:text().notNull(),
  answer:text().notNull(), expires:integer().notNull()
},t=>[primaryKey({columns:[t.user,t.game]})])

export const flights = sqliteTable('flights',{
 user:text().notNull(), id:text().notNull(), stake:integer().notNull(), created:integer().notNull(),
 start:integer().notNull(), crash:integer().notNull(), target:integer().notNull(), auto:integer().notNull(),
 ended:integer(), multiplier:integer(), payout:integer()
}, t=>[primaryKey({columns:[t.user,t.id]}),index('user_flights').on(t.user,t.ended,t.created)])
export const accounts = sqliteTable('accounts',{
 id:text().primaryKey(), login:text().unique(), name:text().notNull(), method:text().notNull(),
 salt:text(), hash:text(), created:integer().notNull(), email:text().unique(),
 nickStyle:text('nick_style'), role:text().notNull().default('player'), extraRoles:text('extra_roles'), verified:integer(),
 roleVersion:integer('role_version').notNull().default(0), renamed:integer(), opening:integer().notNull().default(10000)
})
export const sessions = sqliteTable('sessions',{
 token:text().primaryKey(), user:text().notNull(), expires:integer().notNull()
},t=>[index('sessions_expiry').on(t.expires)])
export const challenges = sqliteTable('challenges',{
 id:text().primaryKey(), kind:text().notNull(), value:text().notNull(), expires:integer().notNull()
},t=>[index('challenges_expiry').on(t.expires)])
export const passkeys = sqliteTable('passkeys',{
 id:text().primaryKey(), user:text().notNull(), key:text().notNull(), counter:integer().notNull()
})

export const promos = sqliteTable('promos',{
 key:text().primaryKey(), code:text().notNull(), source:text().unique().notNull(),
 amount:integer().notNull(), created:integer().notNull()
})
export const inventory = sqliteTable('inventory',{
 user:text().notNull(), id:text().notNull(), item:integer().notNull(), updated:integer().notNull()
},t=>[primaryKey({columns:[t.user,t.id]}),index('inventory_active').on(t.user,t.item)])
export const appearance = sqliteTable('appearance',{
 user:text().primaryKey(), settings:text().notNull()
})

export const openings = sqliteTable('openings',{
 user:text().notNull(), id:text().notNull(), box:integer().notNull(),
 prize:integer().notNull(), instance:text().notNull().unique(), created:integer().notNull()
},t=>[primaryKey({columns:[t.user,t.id]}),index('opened_by_box').on(t.user,t.box)])
