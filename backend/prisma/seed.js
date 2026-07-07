"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Seeding Gateway Docs database...');
    const passwordHash = await bcryptjs_1.default.hash('ChangeMe@123', 12);
    // --- Departments ---
    const departments = await Promise.all([
        { name: 'Computer Science & Engineering', code: 'CSE' },
        { name: 'Mechanical Engineering', code: 'MECH' },
        { name: 'Human Resources', code: 'HR' },
        { name: 'Finance & Accounts', code: 'FIN' },
        { name: 'Academic Affairs', code: 'ACAD' },
        { name: 'Quality Assurance (NAAC/NBA/AICTE)', code: 'IQAC' },
    ].map((d) => prisma.department.upsert({ where: { code: d.code }, update: {}, create: d })));
    // --- Categories ---
    const categoryDefs = [
        { name: 'Standard Operating Procedures', slug: 'sops' },
        { name: 'Institutional Policies', slug: 'policies' },
        { name: 'MOUs & Agreements', slug: 'mous' },
        { name: 'Notices', slug: 'notices' },
        { name: 'Circulars', slug: 'circulars' },
        { name: 'HR Documents', slug: 'hr-documents' },
        { name: 'Academic Documents', slug: 'academic-documents' },
        { name: 'Finance Documents', slug: 'finance-documents' },
        { name: 'NAAC / NBA / AICTE Documents', slug: 'accreditation-documents' },
    ];
    const categories = await Promise.all(categoryDefs.map((c) => prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c })));
    // --- Users (one per role) ---
    const superAdmin = await prisma.user.upsert({
        where: { email: 'admin@gatewaygroup.edu.in' },
        update: {},
        create: {
            email: 'admin@gatewaygroup.edu.in',
            passwordHash,
            firstName: 'System',
            lastName: 'Administrator',
            role: 'SUPER_ADMIN',
        },
    });
    const deptAdmin = await prisma.user.upsert({
        where: { email: 'cse.admin@gatewaygroup.edu.in' },
        update: {},
        create: {
            email: 'cse.admin@gatewaygroup.edu.in',
            passwordHash,
            firstName: 'Department',
            lastName: 'Admin (CSE)',
            role: 'DEPARTMENT_ADMIN',
            departmentId: departments[0].id,
        },
    });
    await prisma.user.upsert({
        where: { email: 'faculty@gatewaygroup.edu.in' },
        update: {},
        create: {
            email: 'faculty@gatewaygroup.edu.in',
            passwordHash,
            firstName: 'Faculty',
            lastName: 'Member',
            role: 'FACULTY',
            departmentId: departments[0].id,
        },
    });
    await prisma.user.upsert({
        where: { email: 'student@gatewaygroup.edu.in' },
        update: {},
        create: {
            email: 'student@gatewaygroup.edu.in',
            passwordHash,
            firstName: 'Sample',
            lastName: 'Student',
            role: 'STUDENT',
            departmentId: departments[0].id,
        },
    });
    // --- Sample published document ---
    const existingDoc = await prisma.document.findFirst({ where: { publicSlug: 'sample-attendance-policy' } });
    if (!existingDoc) {
        const doc = await prisma.document.create({
            data: {
                title: 'Student Attendance Policy 2026',
                description: 'Institutional policy governing minimum attendance requirements for all students.',
                keywords: 'attendance, policy, students, academic',
                status: 'PUBLISHED',
                publishedAt: new Date(),
                categoryId: categories[1].id,
                departmentId: departments[4].id,
                publicSlug: 'sample-attendance-policy',
                uploadedById: deptAdmin.id,
            },
        });
        const version = await prisma.documentVersion.create({
            data: {
                documentId: doc.id,
                versionNumber: 1,
                fileName: 'attendance-policy-v1.pdf',
                fileUrl: 'http://localhost:4000/files/documents/sample-placeholder.pdf',
                fileSizeBytes: 102400,
                mimeType: 'application/pdf',
                storageProvider: 'LOCAL',
                uploadedById: deptAdmin.id,
            },
        });
        await prisma.document.update({ where: { id: doc.id }, data: { currentVersionId: version.id } });
    }
    console.log('✅ Seed complete.');
    console.log('   Super Admin login: admin@gatewaygroup.edu.in / ChangeMe@123');
    console.log('   Department Admin login: cse.admin@gatewaygroup.edu.in / ChangeMe@123');
    console.log('   Faculty login: faculty@gatewaygroup.edu.in / ChangeMe@123');
    console.log('   Student login: student@gatewaygroup.edu.in / ChangeMe@123');
    console.log('   ⚠️  Change all default passwords immediately after first login.');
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