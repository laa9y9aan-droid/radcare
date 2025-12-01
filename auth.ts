import { Express, Request, Response, NextFunction } from "express";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";
import jwt from "jsonwebtoken";

// Secret key for JWT
const JWT_SECRET = process.env.JWT_SECRET || "radcare-jwt-secret-key";
const JWT_EXPIRES_IN = "30d"; // 30 days

const scryptAsync = promisify(scrypt);

// Password hashing and verification functions
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

export async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

// Generate JWT token
function generateToken(userId: number): string {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// Verify JWT token
function verifyToken(token: string): { id: number } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { id: number };
  } catch (err) {
    console.error("Token verification failed:", err);
    return null;
  }
}

export function setupAuth(app: Express) {
  // Authentication middleware
  const isAuthenticated = (req: Request, res: Response, next: NextFunction) => {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log("[Auth] No token provided");
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const token = authHeader.split(" ")[1];
    
    // Verify token
    const decoded = verifyToken(token);
    if (!decoded) {
      console.log("[Auth] Invalid token");
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    // Attach user ID to request
    (req as any).userId = decoded.id;
    
    console.log(`[Auth] Authenticated user ID: ${decoded.id}`);
    next();
  };

  // Register endpoint
  app.post("/api/register", async (req, res) => {
    try {
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(req.body.username);
      if (existingUser) {
        return res.status(400).json({ error: "Username already exists" });
      }

      // Create new user with hashed password
      const user = await storage.createUser({
        ...req.body,
        password: await hashPassword(req.body.password),
      });

      // Create default user preferences after registration
      await storage.createUserPreference({
        userId: user.id,
        language: 'en',
        selectedAreaId: null,
        currentStage: 1
      });
      
      // Generate token
      const token = generateToken(user.id);
      
      console.log(`User ${user.username} (id: ${user.id}) registered and logged in`);
      
      // Don't return the password to the client
      const { password, ...userWithoutPassword } = user;
      res.status(201).json({ user: userWithoutPassword, token });
    } catch (err) {
      console.error("Registration error:", err);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  // Login endpoint
  app.post("/api/login", async (req, res) => {
    try {
      if (!req.body.username || !req.body.password) {
        console.log("Login missing username or password");
        return res.status(400).json({ error: "Username and password are required" });
      }
      
      console.log(`Login attempt for username: ${req.body.username}`);
      
      // Find user by username
      const user = await storage.getUserByUsername(req.body.username);
      
      if (!user) {
        console.log(`User not found: ${req.body.username}`);
        return res.status(401).json({ error: "Invalid username or password" });
      }
      
      console.log(`User found: ${user.username}, checking password...`);
      
      // Debug output for password
      console.log(`Stored password hash: ${user.password}`);
      
      // Check password
      const passwordMatch = await comparePasswords(req.body.password, user.password);
      
      if (!passwordMatch) {
        console.log("Password comparison failed");
        return res.status(401).json({ error: "Invalid username or password" });
      }
      
      // Generate token
      const token = generateToken(user.id);
      
      console.log(`User ${user.username} (id: ${user.id}) logged in successfully`);
      
      // Don't return the password to the client
      const { password, ...userWithoutPassword } = user;
      res.status(200).json({ user: userWithoutPassword, token });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ error: "Login failed" });
    }
  });

  // Get current user endpoint
  app.get("/api/user", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      // Don't return the password to the client
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (err) {
      console.error("Error fetching user:", err);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });
  
  // Make the isAuthenticated middleware available
  (app as any).isAuthenticated = isAuthenticated;
}