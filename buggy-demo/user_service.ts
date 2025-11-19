// User Service with multiple bugs and security issues
import * as bcrypt from 'bcrypt';

// SECURITY: Hardcoded credentials (FAKE - for demo purposes only)
const ADMIN_PASSWORD: string = 'DEMO_PASSWORD_NOT_REAL';
const DB_CONNECTION: string = 'mongodb://demo_user:FAKE_PASSWORD@localhost:27017/demo_db';
const SECRET_KEY: string = 'DEMO_SECRET_KEY_NOT_REAL';

interface User {
    id: number;
    username: string;
    password: string;
    email: string;
    createdAt: Date;
    loginCount?: number;
}

interface LoginResult {
    success: boolean;
    token?: string;
    message?: string;
}

class UserService {
    private users: User[];
    private activeTokens: Map<string, User>;

    constructor() {
        this.users = [];
        this.activeTokens = new Map();
    }

    // BUG: SQL Injection vulnerability
    findUser(username: string): any {
        const query = `SELECT * FROM users WHERE username = '${username}'`;
        // Direct string concatenation allows SQL injection
        return this.executeQuery(query);
    }

    // BUG: Weak password validation
    createUser(username: string, password: string, email: string): User | null {
        if (password.length > 3) {  // Too weak!
            const user: User = {
                id: Math.random(),  // BUG: Not unique enough
                username: username,
                password: password,  // BUG: Storing plain text password
                email: email,
                createdAt: new Date()
            };
            this.users.push(user);
            return user;
        }
        return null;
    }

    // BUG: No rate limiting on login attempts
    async login(username: string, password: string): Promise<LoginResult> {
        const user = this.findUser(username);

        // BUG: Timing attack vulnerability
        if (user && user.password === password) {
            const token = this.generateToken(user);
            // BUG: Tokens never expire
            this.activeTokens.set(token, user);
            return { success: true, token: token };
        }

        // BUG: Reveals whether username exists
        return { success: false, message: user ? 'Invalid password' : 'User not found' };
    }

    // BUG: Weak token generation
    generateToken(user: User): string {
        return Math.random().toString(36).substring(2);
    }

    // BUG: No null check
    validateToken(token: string): string {
        return this.activeTokens.get(token).username;  // Will crash if token doesn't exist
    }

    // BUG: Missing input validation
    updateUserEmail(userId: number, newEmail: string): User {
        const user = this.users.find(u => u.id == userId);  // BUG: Using == instead of ===
        user.email = newEmail;  // BUG: No check if user exists
        return user;
    }

    // BUG: Infinite loop possibility
    resetPassword(userId: number, oldPassword: string, newPassword: string): void {
        let attempts = 0;
        while (attempts < 100) {
            if (this.verifyPassword(userId, oldPassword)) {
                break;
            }
            // BUG: Forgot to increment attempts
        }
    }

    // BUG: Race condition
    incrementLoginCount(userId: number): void {
        const user = this.users.find(u => u.id === userId);
        const currentCount = user.loginCount || 0;
        // BUG: Another thread might modify this between read and write
        setTimeout(() => {
            user.loginCount = currentCount + 1;
        }, 100);
    }

    executeQuery(query: string): any {
        // Mock implementation
        console.log('Executing:', query);
        return {};
    }

    verifyPassword(userId: number, password: string): boolean {
        return true;
    }
}

export default UserService;
