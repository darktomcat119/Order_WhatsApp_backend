"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt_1 = __importDefault(require("bcrypt"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('Seeding database...');
    // Create SUPER_ADMIN user (only way to create SUPER_ADMIN)
    const adminPassword = await bcrypt_1.default.hash('admin123', 10);
    const admin = await prisma.user.upsert({
        where: { username: 'admin' },
        update: {},
        create: {
            username: 'admin',
            email: 'admin@example.com',
            passwordHash: adminPassword,
            role: client_1.UserRole.SUPER_ADMIN,
        },
    });
    console.log('Created SUPER_ADMIN user:', admin.username);
    console.log('  Username: admin');
    console.log('  Password: admin123');
    console.log('  Note: SUPER_ADMIN can only be created via seeder, not through registration');
    // Create regular user
    const userPassword = await bcrypt_1.default.hash('user123', 10);
    const user = await prisma.user.upsert({
        where: { username: 'user' },
        update: {},
        create: {
            username: 'user',
            email: 'user@example.com',
            passwordHash: userPassword,
            role: client_1.UserRole.USER,
        },
    });
    console.log('Created USER:', user.username);
    console.log('  Username: user');
    console.log('  Password: user123');
    console.log('\nSeeding completed!');
    console.log('\nDefault users created:');
    console.log('1. SUPER_ADMIN - admin / admin123');
    console.log('2. USER - user / user123');
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map