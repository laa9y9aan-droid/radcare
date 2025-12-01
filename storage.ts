import { 
  users, type User, type InsertUser,
  userPreferences, type UserPreference, type InsertUserPreference,
  reminders, type Reminder, type InsertReminder
} from "@shared/schema";

// Utility function to safely convert undefined to null
function nullify<T>(value: T | undefined): T | null {
  return value === undefined ? null : value;
}

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<Omit<InsertUser, 'username' | 'password'>>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  
  // User preference operations
  getUserPreference(userId: number): Promise<UserPreference | undefined>;
  createUserPreference(preference: InsertUserPreference): Promise<UserPreference>;
  updateUserPreference(id: number, preference: Partial<InsertUserPreference>): Promise<UserPreference | undefined>;
  
  // Reminder operations
  getReminder(id: number): Promise<Reminder | undefined>;
  getUserReminders(userId: number): Promise<Reminder[]>;
  createReminder(reminder: InsertReminder): Promise<Reminder>;
  deleteReminder(id: number): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private userPreferences: Map<number, UserPreference>;
  private reminders: Map<number, Reminder>;
  private currentUserId: number;
  private currentPreferenceId: number;
  private currentReminderId: number;

  constructor() {
    this.users = new Map();
    this.userPreferences = new Map();
    this.reminders = new Map();
    this.currentUserId = 1;
    this.currentPreferenceId = 1;
    this.currentReminderId = 1;
    console.log("[Storage] Memory storage initialized");
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    for (const user of this.users.values()) {
      if (user.username === username) {
        return user;
      }
    }
    return undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    
    // Ensure all properties are properly set with defaults for null values
    const user: User = {
      id,
      username: insertUser.username,
      password: insertUser.password,
      fullName: insertUser.fullName ?? null,
      gender: insertUser.gender ?? null,
      cancerType: insertUser.cancerType ?? null,
      dateOfBirth: insertUser.dateOfBirth ?? null,
      totalSessions: insertUser.totalSessions ?? null,
      remainingSessions: insertUser.remainingSessions ?? null,
      medicalRecordNumber: insertUser.medicalRecordNumber ?? null,
      idNumber: insertUser.idNumber ?? null,
      role: insertUser.role ?? "patient",
      employeeNumber: insertUser.employeeNumber ?? null
    };
    
    this.users.set(id, user);
    
    return user;
  }

  async updateUser(id: number, updates: Partial<Omit<InsertUser, 'username' | 'password'>>): Promise<User | undefined> {
    const existingUser = this.users.get(id);
    if (!existingUser) {
      return undefined;
    }
    
    const updatedUser: User = {
      ...existingUser,
      ...updates,
    };
    
    this.users.set(id, updatedUser);
    
    return updatedUser;
  }
  
  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async getUserPreference(userId: number): Promise<UserPreference | undefined> {
    for (const preference of this.userPreferences.values()) {
      if (preference.userId === userId) {
        return preference;
      }
    }
    return undefined;
  }

  async createUserPreference(insertPreference: InsertUserPreference): Promise<UserPreference> {
    const id = this.currentPreferenceId++;
    
    // Ensure all required properties are set properly
    if (!insertPreference.language) {
      insertPreference.language = 'en'; // Default to English
    }
    
    if (insertPreference.currentStage === undefined) {
      insertPreference.currentStage = 1; // Default to stage 1
    }
    
    // Create the preference object with all required fields
    const preference: UserPreference = { 
      id,
      userId: insertPreference.userId,
      language: insertPreference.language as string, // Force non-undefined
      selectedAreaId: insertPreference.selectedAreaId ?? null,
      currentStage: insertPreference.currentStage as number // Force non-undefined
    };
    
    this.userPreferences.set(id, preference);
    
    return preference;
  }

  async updateUserPreference(id: number, partialPreference: Partial<InsertUserPreference>): Promise<UserPreference | undefined> {
    const existingPreference = this.userPreferences.get(id);
    if (!existingPreference) {
      return undefined;
    }
    
    const updatedPreference: UserPreference = {
      ...existingPreference,
      ...partialPreference,
    };
    
    this.userPreferences.set(id, updatedPreference);
    
    return updatedPreference;
  }

  async getReminder(id: number): Promise<Reminder | undefined> {
    return this.reminders.get(id);
  }

  async getUserReminders(userId: number): Promise<Reminder[]> {
    const userReminders: Reminder[] = [];
    
    for (const reminder of this.reminders.values()) {
      if (reminder.userId === userId) {
        userReminders.push(reminder);
      }
    }
    
    return userReminders;
  }

  async createReminder(insertReminder: InsertReminder): Promise<Reminder> {
    const id = this.currentReminderId++;
    
    // Ensure all properties are properly set with defaults for null values
    const reminder: Reminder = { 
      id,
      title: insertReminder.title,
      type: insertReminder.type,
      userId: insertReminder.userId,
      titleAr: insertReminder.titleAr,
      location: insertReminder.location ?? null,
      locationAr: insertReminder.locationAr ?? null,
      datetime: insertReminder.datetime ?? null,
      datetimeAr: insertReminder.datetimeAr ?? null,
      instructions: insertReminder.instructions ?? null,
      instructionsAr: insertReminder.instructionsAr ?? null,
      schedule: insertReminder.schedule ?? null,
      scheduleAr: insertReminder.scheduleAr ?? null
    };
    
    this.reminders.set(id, reminder);
    
    return reminder;
  }

  async deleteReminder(id: number): Promise<void> {
    this.reminders.delete(id);
  }
}

export const storage = new MemStorage();