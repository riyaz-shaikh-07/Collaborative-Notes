import { query, closePool } from "../config/database";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";

/**
 * Initialize database schema and seed data
 */
async function initDatabase(): Promise<void> {
  try {
    console.log("[Init] Starting database initialization...\n");

    // Enable UUID extension
    await query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);
    console.log("[Init] UUID extension enabled");

    // Create enum types
    await query(`
      DO $$ BEGIN
        CREATE TYPE user_role AS ENUM ('admin', 'editor', 'viewer');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    console.log("[Init] User role enum created");

    await query(`
      DO $$ BEGIN
        CREATE TYPE collaborator_access AS ENUM ('editor', 'viewer');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    console.log("[Init] Collaborator access enum created");

    await query(`
      DO $$ BEGIN
        CREATE TYPE activity_action AS ENUM (
          'created_note',
          'edited_note',
          'deleted_note',
          'added_collaborator',
          'removed_collaborator',
          'viewed_note',
          'generated_share_link'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    console.log("[Init] Activity action enum created");

    // Create Users table
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role user_role DEFAULT 'editor',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    console.log("[Init] Users table created");

    // Create Notes table
    await query(`
      CREATE TABLE IF NOT EXISTS notes (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        title VARCHAR(500) NOT NULL DEFAULT 'Untitled Note',
        content TEXT DEFAULT '',
        owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        share_token VARCHAR(64) UNIQUE,
        is_public BOOLEAN DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    console.log("[Init] Notes table created");

    // Create Collaborators table
    await query(`
      CREATE TABLE IF NOT EXISTS collaborators (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        note_id UUID NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        access_level collaborator_access DEFAULT 'viewer',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(note_id, user_id)
      );
    `);
    console.log("[Init] Collaborators table created");

    // Create Activity Log table
    await query(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        action activity_action NOT NULL,
        note_id UUID REFERENCES notes(id) ON DELETE SET NULL,
        metadata JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    console.log("[Init] Activity logs table created");

    // Create indexes for better query performance
    await query(
      `CREATE INDEX IF NOT EXISTS idx_notes_owner ON notes(owner_id);`
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_notes_share_token ON notes(share_token);`
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_notes_updated ON notes(updated_at DESC);`
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_collaborators_note ON collaborators(note_id);`
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_collaborators_user ON collaborators(user_id);`
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_logs(user_id);`
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_activity_note ON activity_logs(note_id);`
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);`
    );

    // Full-text search indexes
    await query(
      `CREATE INDEX IF NOT EXISTS idx_notes_title_search ON notes USING gin(to_tsvector('english', title));`
    );
    await query(
      `CREATE INDEX IF NOT EXISTS idx_notes_content_search ON notes USING gin(to_tsvector('english', content));`
    );
    console.log("[Init] Indexes created");

    // Create updated_at trigger function
    await query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `);
    console.log("[Init] Trigger function created");

    // Create triggers for updated_at
    await query(`
      DROP TRIGGER IF EXISTS update_users_updated_at ON users;
      CREATE TRIGGER update_users_updated_at
        BEFORE UPDATE ON users
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);

    await query(`
      DROP TRIGGER IF EXISTS update_notes_updated_at ON notes;
      CREATE TRIGGER update_notes_updated_at
        BEFORE UPDATE ON notes
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);
    console.log("[Init] Triggers created");

    // Create default admin user if not exists
    const adminEmail = "admin@yopmail.com";
    const existingAdmin = await query<{ id: string }>(
      "SELECT id FROM users WHERE email = $1",
      [adminEmail]
    );

    if (existingAdmin.rows.length === 0) {
      const hashedPassword = await bcrypt.hash("admin123", 12);
      await query(
        `INSERT INTO users (id, email, password, name, role) VALUES ($1, $2, $3, $4, $5)`,
        [uuidv4(), adminEmail, hashedPassword, "Admin User", "admin"]
      );
      console.log("[Init] Default admin user created");
    } else {
      console.log("[Init] Admin user already exists");
    }

    console.log("\n[Init] Database initialization complete!\n");

    console.log("Database Schema:");
    console.log("================");
    console.log("Tables:");
    console.log("  - users: User accounts with roles (admin, editor, viewer)");
    console.log("  - notes: Notes with title, content, owner reference");
    console.log(
      "  - collaborators: Note sharing with access levels (editor, viewer)"
    );
    console.log("  - activity_logs: Action history tracking\n");
    console.log("Default Admin Credentials:");
    console.log("  - Email: admin@yopmail.com");
    console.log("  - Password: admin123\n");
  } catch (error) {
    console.error("[Init] Database initialization failed:", error);
    process.exit(1);
  } finally {
    await closePool();
  }
}

initDatabase();
