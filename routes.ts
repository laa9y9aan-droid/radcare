import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { User as SelectUser, insertUserSchema, insertReminderSchema, insertUserPreferenceSchema } from "@shared/schema";
import { z } from "zod";
import { ZodError } from "zod-validation-error";
import { setupAuth, hashPassword } from "./auth";

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication with JWT-based auth
  setupAuth(app);
  
  // Get the isAuthenticated middleware from auth setup
  const isAuthenticated = (app as any).isAuthenticated;
  
  // Helper function to get authenticated user or return error response
  const getAuthUser = async (req: Request, res: Response): Promise<SelectUser | null> => {
    // User ID will be attached to request by isAuthenticated middleware
    const userId = (req as any).userId;
    
    if (!userId) {
      console.log('[getAuthUser] No userId in request');
      res.status(401).json({ error: "Not authenticated" });
      return null;
    }
    
    try {
      const user = await storage.getUser(userId);
      if (!user) {
        console.log('[getAuthUser] User not found for ID:', userId);
        res.status(401).json({ error: "User not found" });
        return null;
      }
      
      console.log('[getAuthUser] User found:', user.id);
      return user;
    } catch (err) {
      console.error('[getAuthUser] Error getting user:', err);
      res.status(500).json({ error: "Server error" });
      return null;
    }
  };

  // User preferences routes
  app.post("/api/preferences", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = await getAuthUser(req, res);
      if (!user) return; // Response already sent by getAuthUser
      
      // Use the user id from the authenticated user
      const preferenceData = {
        ...req.body,
        userId: user.id
      };
      
      const preference = await storage.createUserPreference(preferenceData);
      res.status(201).json(preference);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid preference data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error creating preference" });
      }
    }
  });

  // Get current user's preferences 
  app.get("/api/preferences", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = await getAuthUser(req, res);
      if (!user) return; // Response already sent by getAuthUser
      
      const preference = await storage.getUserPreference(user.id);
      
      if (!preference) {
        return res.status(404).json({ message: "Preference not found" });
      }
      
      res.json(preference);
    } catch (error) {
      res.status(500).json({ message: "Error fetching preference" });
    }
  });
  
  // Legacy endpoint - will be deprecated
  app.get("/api/preferences/:userId", async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      
      const preference = await storage.getUserPreference(userId);
      if (!preference) {
        return res.status(404).json({ message: "Preference not found" });
      }
      
      res.json(preference);
    } catch (error) {
      res.status(500).json({ message: "Error fetching preference" });
    }
  });

  // Update current user's preferences
  app.patch("/api/preferences", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = await getAuthUser(req, res);
      if (!user) return; // Response already sent by getAuthUser
      
      // Get the user's preference
      const userPreference = await storage.getUserPreference(user.id);
      if (!userPreference) {
        return res.status(404).json({ message: "Preference not found" });
      }
      
      // Update the preference
      const preference = await storage.updateUserPreference(userPreference.id, req.body);
      if (!preference) {
        return res.status(404).json({ message: "Preference not found" });
      }
      
      res.json(preference);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid preference data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error updating preference" });
      }
    }
  });

  // Reminders routes
  app.post("/api/reminders", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = await getAuthUser(req, res);
      if (!user) return; // Response already sent by getAuthUser
      
      // Use the user id from the authenticated user
      const reminderData = {
        ...req.body,
        userId: user.id
      };
      
      const reminder = await storage.createReminder(reminderData);
      res.status(201).json(reminder);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid reminder data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error creating reminder" });
      }
    }
  });

  // Get current user's reminders
  app.get("/api/reminders", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = await getAuthUser(req, res);
      if (!user) return; // Response already sent by getAuthUser
      
      const reminders = await storage.getUserReminders(user.id);
      res.json(reminders);
    } catch (error) {
      res.status(500).json({ message: "Error fetching reminders" });
    }
  });
  
  // Legacy endpoint - will be deprecated
  app.get("/api/reminders/:userId", async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      
      const reminders = await storage.getUserReminders(userId);
      res.json(reminders);
    } catch (error) {
      res.status(500).json({ message: "Error fetching reminders" });
    }
  });

  app.delete("/api/reminders/:id", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = await getAuthUser(req, res);
      if (!user) return; // Response already sent by getAuthUser
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid reminder ID" });
      }
      
      // First, check if this reminder belongs to the authenticated user
      const reminder = await storage.getReminder(id);
      if (!reminder) {
        return res.status(404).json({ message: "Reminder not found" });
      }
      
      if (reminder.userId !== user.id) {
        return res.status(403).json({ message: "You do not have permission to delete this reminder" });
      }
      
      await storage.deleteReminder(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Error deleting reminder" });
    }
  });
  
  // User profile update endpoint
  app.patch("/api/user", isAuthenticated, async (req: Request, res: Response) => {
    try {
      // Get authenticated user using the helper function
      const user = await getAuthUser(req, res);
      if (!user) return; // Response already sent by getAuthUser
      
      console.log('Processing profile update for user:', user.id);
      
      // Allow updating these fields
      const allowedFields = [
        'fullName', 
        'gender', 
        'cancerType', 
        'dateOfBirth', 
        'totalSessions', 
        'remainingSessions',
        'medicalRecordNumber',
        'idNumber'
      ];
      const updates: Record<string, any> = {};
      
      for (const field of allowedFields) {
        if (field in req.body) {
          updates[field] = req.body[field];
        }
      }
      
      console.log('Updating user with fields:', updates);
      
      // Update the user in storage
      const updatedUser = await storage.updateUser(user.id, updates);
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }
      
      // Don't return the password to the client
      const { password, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error('Error updating user profile:', error);
      res.status(500).json({ error: 'Failed to update profile' });
    }
  });

  // Doctor endpoints
  
  // Get all patients (only accessible to doctors)
  app.get("/api/patients", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = await getAuthUser(req, res);
      if (!user) return; // Response already sent by getAuthUser
      
      // Check if user is a doctor
      if (user.role !== 'doctor') {
        return res.status(403).json({ error: "Access denied. Only doctors can access patient list." });
      }
      
      // Get all users who are patients
      const allUsers = await storage.getAllUsers();
      const patients = allUsers.filter((u: any) => u.role !== 'doctor');
      
      // Remove password from response
      const patientsWithoutPasswords = patients.map((patient: any) => {
        const { password, ...patientWithoutPassword } = patient;
        return patientWithoutPassword;
      });
      
      res.json(patientsWithoutPasswords);
    } catch (error) {
      console.error('Error fetching patients:', error);
      res.status(500).json({ error: 'Failed to fetch patients' });
    }
  });

  // Link patient to medical record number (doctor only)
  app.post("/api/link-patient", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = await getAuthUser(req, res);
      if (!user) return; // Response already sent by getAuthUser
      
      // Check if user is a doctor
      if (user.role !== 'doctor') {
        return res.status(403).json({ error: "Access denied. Only doctors can link patients." });
      }
      
      // Validate the request body
      const { username, medicalRecordNumber } = req.body;
      
      if (!username || !medicalRecordNumber) {
        return res.status(400).json({ error: "Username and medical record number are required" });
      }
      
      // Find the patient by username
      const patient = await storage.getUserByUsername(username);
      
      if (!patient) {
        return res.status(404).json({ error: "Patient not found" });
      }
      
      // Update the patient with the medical record number
      const updatedPatient = await storage.updateUser(patient.id, { 
        medicalRecordNumber,
        role: 'patient' // Ensure the user is a patient
      });
      
      if (!updatedPatient) {
        return res.status(500).json({ error: "Failed to update patient" });
      }
      
      // Return success response with patient information (without password)
      const { password, ...patientWithoutPassword } = updatedPatient;
      res.status(200).json(patientWithoutPassword);
    } catch (error) {
      console.error('Error linking patient:', error);
      res.status(500).json({ error: 'Failed to link patient' });
    }
  });
  
  // Seed a doctor user for testing
  app.get("/api/seed-doctor", async (req: Request, res: Response) => {
    try {
      // Check if doctor already exists
      const existingDoctor = await storage.getUserByUsername("doctor");
      
      if (existingDoctor) {
        return res.status(200).json({ 
          message: "Doctor user already exists", 
          doctor: { 
            id: existingDoctor.id, 
            username: existingDoctor.username,
            role: existingDoctor.role
          } 
        });
      }
      
      // Create doctor user with hashed password
      const hashedPassword = await hashPassword("password123");
      
      const doctor = await storage.createUser({
        username: "doctor",
        password: hashedPassword,
        fullName: "Dr. Smith",
        gender: "male",
        role: "doctor"
      });
      
      res.status(201).json({ 
        message: "Doctor user created successfully", 
        doctor: { 
          id: doctor.id, 
          username: doctor.username,
          role: doctor.role
        } 
      });
    } catch (error) {
      console.error('Error creating doctor user:', error);
      res.status(500).json({ error: 'Failed to create doctor user' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}