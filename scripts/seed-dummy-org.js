import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("❌ MONGODB_URI is not defined in environment variables!");
  process.exit(1);
}

// Schemas
const OrganizationSchema = new mongoose.Schema(
  {
    orgId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    slug: { type: String },
    logo: { type: String, default: "/assets/icons/logo.png" },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    website: { type: String, default: "" },
    address: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const OfficeLocationSchema = new mongoose.Schema(
  {
    organizationId: { type: String, required: true, index: true },
    officeName: { type: String, default: "Headquarters Office" },
    latitude: { type: Number, default: 28.5355 },
    longitude: { type: Number, default: 77.3910 },
    radiusMeters: { type: Number, default: 50 },
    matchThreshold: { type: Number, default: 75 },
    shiftStart: { type: String, default: "10:00" },
    shiftEnd: { type: String, default: "19:00" },
    gracePeriod: { type: Number, default: 15 },
    halfDayHours: { type: Number, default: 4.5 },
    fullDayHours: { type: Number, default: 8.0 },
    weeklyOffDays: { type: [String], default: ["Saturday", "Sunday"] },
    strictGeofence: { type: Boolean, default: true },
    requireLiveness: { type: Boolean, default: true },
    companyName: { type: String, default: "KRAVY & CO" },
    companyEmail: { type: String, default: "contact@kravy.in" },
    companyPhone: { type: String, default: "+91 8826073117" },
    companyWebsite: { type: String, default: "https://magicscale.in" },
    companyTagline: { type: String, default: "Building Next-Gen Enterprise Platforms" },
    companyAddress: { type: String, default: "3rd Floor, 599 Rajokari, New Delhi - 110038" },
    companyLogo: { type: String, default: "/assets/icons/logo.png" },
    companyRepresentative: { type: String, default: "Akash Verma" },
    companyDesignation: { type: String, default: "Founder & CEO" },
    taxId: { type: String, default: "GSTIN07AAAAA0000A1Z5" },
    cin: { type: String, default: "U72900DL2024PTC123456" },
  },
  { timestamps: true }
);

const DepartmentSchema = new mongoose.Schema(
  {
    organizationId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    designations: { type: [String], default: [] },
  },
  { timestamps: true }
);

const EmployeeSchema = new mongoose.Schema(
  {
    organizationId: { type: String, required: true, index: true },
    clerkId: { type: String, default: null, index: true },
    role: { type: String, enum: ["org:admin", "org:member", "TEAM_LEAD"], default: "org:member" },
    isTeamLead: { type: Boolean, default: false },
    teamLead: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", default: null },
    teamLeads: [{ type: mongoose.Schema.Types.ObjectId, ref: "Employee" }],
    employeeId: { type: String, required: true, uppercase: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, required: true },
    department: { type: String, required: true, default: "General" },
    designation: { type: String, required: true },
    employmentType: { type: String, enum: ["Full-Time", "Part-Time", "Contract", "Intern"], default: "Full-Time" },
    status: { type: String, enum: ["Active", "On Leave", "Probation", "Inactive", "Terminated"], default: "Active" },
    joiningDate: { type: Date, default: Date.now },
    salary: { type: Number, default: 0 },
    monthlyCasualLeavesQuota: { type: Number, default: 4 },
    avatar: { type: String, default: "" },
    gender: { type: String, enum: ["Male", "Female"], default: "Male" },
    dateOfBirth: { type: Date, default: null },
    workLocation: { type: String, default: "Delhi (In-Office)" },
    address: {
      street: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      postalCode: { type: String, default: "" },
      country: { type: String, default: "India" },
    },
    bankDetails: {
      accountHolderName: { type: String, default: "" },
      bankName: { type: String, default: "" },
      accountNumber: { type: String, default: "" },
      ifscCode: { type: String, default: "" },
      branchName: { type: String, default: "" },
      upiId: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

const PunchVerificationSchema = new mongoose.Schema(
  {
    time: { type: Date, default: Date.now },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    accuracyMeters: { type: Number, default: 8 },
    distanceMeters: { type: Number, required: true },
    withinGeofence: { type: Boolean, required: true, default: true },
    selfieUrl: { type: String, required: true },
    faceMatchConfidence: { type: Number, default: 98.5 },
    faceMatched: { type: Boolean, required: true, default: true },
    verificationMethod: { type: String, default: "REKOGNITION" },
    status: { type: String, default: "SUCCESS" },
  },
  { _id: false }
);

const AttendancePunchSchema = new mongoose.Schema(
  {
    organizationId: { type: String, required: true, index: true },
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    clerkId: { type: String, index: true },
    date: { type: String, required: true, index: true },
    checkIn: { type: PunchVerificationSchema, default: null },
    checkOut: { type: PunchVerificationSchema, default: null },
    durationMinutes: { type: Number, default: 0 },
    status: { type: String, enum: ["IN_PROGRESS", "COMPLETED", "FAILED"], default: "IN_PROGRESS" },
  },
  { timestamps: true }
);

const LeaveSchema = new mongoose.Schema(
  {
    organizationId: { type: String, required: true, index: true },
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
    employeeName: { type: String, default: "" },
    employeeEmail: { type: String, default: "" },
    department: { type: String, default: "General" },
    avatar: { type: String, default: "" },
    type: { type: String, default: "Casual Leave" },
    dayType: { type: String, default: "FULL_DAY" },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    totalDays: { type: Number, default: 1 },
    reason: { type: String, default: "" },
    status: { type: String, default: "APPROVED" },
  },
  { timestamps: true }
);

// Models
const Organization = mongoose.models.Organization || mongoose.model("Organization", OrganizationSchema);
const OfficeLocation = mongoose.models.OfficeLocation || mongoose.model("OfficeLocation", OfficeLocationSchema);
const Department = mongoose.models.Department || mongoose.model("Department", DepartmentSchema);
const Employee = mongoose.models.Employee || mongoose.model("Employee", EmployeeSchema);
const AttendancePunch = mongoose.models.AttendancePunch || mongoose.model("AttendancePunch", AttendancePunchSchema);
const Leave = mongoose.models.Leave || mongoose.model("Leave", LeaveSchema);

async function seed() {
  console.log("🌱 Connecting to MongoDB Atlas...");
  await mongoose.connect(MONGODB_URI);
  console.log("✅ Connected successfully!");

  const targetOrgIds = ["org_3Kv4PaBfDgGxCg1EhfjZaTQMTX0", "default_org"];

  for (const orgId of targetOrgIds) {
    console.log(`\n🏢 Seeding organization data for: [${orgId}]`);

    // 1. Upsert Organization Profile
    await Organization.findOneAndUpdate(
      { orgId },
      {
        orgId,
        name: "KRAVY & CO",
        slug: "kravy-co",
        logo: "/assets/icons/logo.png",
        email: "support@kravy.in",
        phone: "+91 8826073117",
        website: "https://magicscale.in",
        address: "3rd Floor, 599 Rajokari, New Delhi - 110038",
        isActive: true,
      },
      { upsert: true, new: true }
    );
    console.log(`  ✓ Organization profile set.`);

    // 2. Upsert Office Location & Geofence
    await OfficeLocation.findOneAndUpdate(
      { organizationId: orgId },
      {
        organizationId: orgId,
        officeName: "Kravy Headquarters - Innovation Lab",
        latitude: 28.5355,
        longitude: 77.3910,
        radiusMeters: 50,
        matchThreshold: 75,
        shiftStart: "10:00",
        shiftEnd: "19:00",
        gracePeriod: 15,
        halfDayHours: 4.5,
        fullDayHours: 8.0,
        weeklyOffDays: ["Saturday", "Sunday"],
        strictGeofence: true,
        requireLiveness: true,
        companyName: "KRAVY & CO",
        companyEmail: "support@kravy.in",
        companyPhone: "+91 8826073117",
        companyWebsite: "https://magicscale.in",
        companyTagline: "Next-Gen Enterprise Solutions & Cloud Applications",
        companyAddress: "3rd Floor, 599 Rajokari, New Delhi - 110038",
        companyLogo: "/assets/icons/logo.png",
        companyRepresentative: "Akash Verma",
        companyDesignation: "Founder & Director",
        taxId: "07AAAAA0000A1Z5",
        cin: "U72900DL2024PTC123456",
      },
      { upsert: true, new: true }
    );
    console.log(`  ✓ Office Location & Geofence parameters set.`);

    // 3. Upsert Departments
    const departmentsData = [
      {
        name: "Engineering",
        designations: [
          "Lead Full Stack Developer",
          "Senior Frontend Engineer",
          "Backend Developer",
          "Mobile App Engineer",
          "Full Stack Developer Intern",
          "QA Specialist",
        ],
      },
      {
        name: "Design & Product",
        designations: ["UI/UX Product Designer", "Product Manager", "Brand Designer"],
      },
      {
        name: "Human Resources",
        designations: ["HR Operations Executive", "Talent Acquisition Lead", "HR Generalist"],
      },
      {
        name: "Sales & Marketing",
        designations: ["Business Development Manager", "Growth Specialist", "Client Success Associate"],
      },
    ];

    for (const dept of departmentsData) {
      await Department.findOneAndUpdate(
        { organizationId: orgId, name: dept.name },
        { organizationId: orgId, name: dept.name, designations: dept.designations },
        { upsert: true }
      );
    }
    console.log(`  ✓ 4 Core Departments seeded.`);

    // 4. Upsert Dummy Employees
    const dummyEmployees = [
      {
        employeeId: "EMP-1001",
        firstName: "Aman",
        lastName: "Sharma",
        email: "aman.sharma@kravy.in",
        phone: "+91 9876543210",
        department: "Engineering",
        designation: "Lead Full Stack Developer",
        employmentType: "Full-Time",
        status: "Active",
        role: "TEAM_LEAD",
        isTeamLead: true,
        salary: 120000,
        joiningDate: new Date("2024-01-15"),
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face",
        gender: "Male",
        address: { city: "New Delhi", state: "Delhi", country: "India" },
        bankDetails: { bankName: "HDFC Bank", accountNumber: "50100234567890", ifscCode: "HDFC0000123" },
      },
      {
        employeeId: "EMP-1002",
        firstName: "Priya",
        lastName: "Patel",
        email: "priya.patel@kravy.in",
        phone: "+91 9811223344",
        department: "Engineering",
        designation: "Senior Frontend Engineer",
        employmentType: "Full-Time",
        status: "Active",
        role: "org:member",
        isTeamLead: false,
        salary: 95000,
        joiningDate: new Date("2024-03-01"),
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&crop=face",
        gender: "Female",
        address: { city: "Gurugram", state: "Haryana", country: "India" },
        bankDetails: { bankName: "ICICI Bank", accountNumber: "000105123456", ifscCode: "ICIC0000001" },
      },
      {
        employeeId: "EMP-1003",
        firstName: "Rahul",
        lastName: "Verma",
        email: "rahul.verma@kravy.in",
        phone: "+91 9899112233",
        department: "Engineering",
        designation: "Backend Developer",
        employmentType: "Full-Time",
        status: "Active",
        role: "org:member",
        isTeamLead: false,
        salary: 75000,
        joiningDate: new Date("2024-06-10"),
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
        gender: "Male",
        address: { city: "Noida", state: "Uttar Pradesh", country: "India" },
        bankDetails: { bankName: "State Bank of India", accountNumber: "20123456789", ifscCode: "SBIN0001234" },
      },
      {
        employeeId: "EMP-1004",
        firstName: "Ananya",
        lastName: "Gupta",
        email: "ananya.gupta@kravy.in",
        phone: "+91 9871122334",
        department: "Design & Product",
        designation: "UI/UX Product Designer",
        employmentType: "Full-Time",
        status: "Active",
        role: "org:member",
        isTeamLead: false,
        salary: 80000,
        joiningDate: new Date("2024-04-12"),
        avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&h=150&fit=crop&crop=face",
        gender: "Female",
        address: { city: "New Delhi", state: "Delhi", country: "India" },
        bankDetails: { bankName: "Axis Bank", accountNumber: "918010012345678", ifscCode: "UTIB0000123" },
      },
      {
        employeeId: "EMP-1005",
        firstName: "Vikram",
        lastName: "Singh",
        email: "vikram.singh@kravy.in",
        phone: "+91 9955443322",
        department: "Engineering",
        designation: "Mobile App Engineer",
        employmentType: "Full-Time",
        status: "Active",
        role: "org:member",
        isTeamLead: false,
        salary: 85000,
        joiningDate: new Date("2024-07-01"),
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face",
        gender: "Male",
        address: { city: "Faridabad", state: "Haryana", country: "India" },
        bankDetails: { bankName: "Kotak Mahindra Bank", accountNumber: "1234567890", ifscCode: "KKBK0000123" },
      },
      {
        employeeId: "EMP-1006",
        firstName: "Neha",
        lastName: "Sharma",
        email: "neha.sharma@kravy.in",
        phone: "+91 9810987654",
        department: "Human Resources",
        designation: "HR Operations Executive",
        employmentType: "Full-Time",
        status: "Active",
        role: "org:member",
        isTeamLead: false,
        salary: 60000,
        joiningDate: new Date("2024-02-20"),
        avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face",
        gender: "Female",
        address: { city: "New Delhi", state: "Delhi", country: "India" },
        bankDetails: { bankName: "HDFC Bank", accountNumber: "50100987654321", ifscCode: "HDFC0000123" },
      },
      {
        employeeId: "EMP-1007",
        firstName: "Ramveer",
        lastName: "Singh",
        email: "ramveer@kravy.in",
        phone: "+91 9911887766",
        department: "Engineering",
        designation: "Full Stack Developer Intern",
        employmentType: "Intern",
        status: "Probation",
        role: "org:member",
        isTeamLead: false,
        salary: 15000,
        joiningDate: new Date("2024-11-25"),
        avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&h=150&fit=crop&crop=face",
        gender: "Male",
        address: { city: "New Delhi", state: "Delhi", country: "India" },
        bankDetails: { bankName: "Paytm Payments Bank", accountNumber: "919911887766", ifscCode: "PYTM0123456" },
      },
      {
        employeeId: "EMP-1008",
        firstName: "Kavita",
        lastName: "Reddy",
        email: "kavita.reddy@kravy.in",
        phone: "+91 9711554433",
        department: "Engineering",
        designation: "QA Specialist",
        employmentType: "Full-Time",
        status: "On Leave",
        role: "org:member",
        isTeamLead: false,
        salary: 65000,
        joiningDate: new Date("2024-05-18"),
        avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&h=150&fit=crop&crop=face",
        gender: "Female",
        address: { city: "Bengaluru", state: "Karnataka", country: "India" },
        bankDetails: { bankName: "HDFC Bank", accountNumber: "50100345678901", ifscCode: "HDFC0000123" },
      },
    ];

    const seededEmployees = [];
    for (const empData of dummyEmployees) {
      const saved = await Employee.findOneAndUpdate(
        { organizationId: orgId, employeeId: empData.employeeId },
        { ...empData, organizationId: orgId },
        { upsert: true, new: true }
      );
      seededEmployees.push(saved);
    }
    console.log(`  ✓ ${seededEmployees.length} Test Employees seeded.`);

    // 5. Seed Attendance for today
    const todayStr = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    const now = new Date();

    const attendanceRecords = [
      // Aman Sharma - Present (Checked In & Out)
      {
        employee: seededEmployees[0],
        checkInTime: new Date(new Date().setHours(9, 52, 0)),
        checkOutTime: new Date(new Date().setHours(19, 5, 0)),
        duration: 553,
        status: "COMPLETED",
      },
      // Priya Patel - Present (Checked In)
      {
        employee: seededEmployees[1],
        checkInTime: new Date(new Date().setHours(9, 58, 0)),
        checkOutTime: null,
        duration: 240,
        status: "IN_PROGRESS",
      },
      // Rahul Verma - Present (Late Check In)
      {
        employee: seededEmployees[2],
        checkInTime: new Date(new Date().setHours(10, 25, 0)),
        checkOutTime: null,
        duration: 215,
        status: "IN_PROGRESS",
      },
      // Ananya Gupta - Present (Checked In)
      {
        employee: seededEmployees[3],
        checkInTime: new Date(new Date().setHours(9, 45, 0)),
        checkOutTime: null,
        duration: 255,
        status: "IN_PROGRESS",
      },
      // Vikram Singh - Present (Checked In)
      {
        employee: seededEmployees[4],
        checkInTime: new Date(new Date().setHours(10, 5, 0)),
        checkOutTime: null,
        duration: 235,
        status: "IN_PROGRESS",
      },
      // Ramveer Singh - Present (Checked In)
      {
        employee: seededEmployees[6],
        checkInTime: new Date(new Date().setHours(9, 50, 0)),
        checkOutTime: null,
        duration: 250,
        status: "IN_PROGRESS",
      },
    ];

    for (const att of attendanceRecords) {
      if (!att.employee?._id) continue;
      await AttendancePunch.findOneAndUpdate(
        { organizationId: orgId, employeeId: att.employee._id, date: todayStr },
        {
          organizationId: orgId,
          employeeId: att.employee._id,
          date: todayStr,
          checkIn: {
            time: att.checkInTime,
            latitude: 28.53552,
            longitude: 77.39101,
            accuracyMeters: 6,
            distanceMeters: 4.2,
            withinGeofence: true,
            selfieUrl: att.employee.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
            faceMatchConfidence: 98.7,
            faceMatched: true,
            verificationMethod: "REKOGNITION",
            status: "SUCCESS",
          },
          checkOut: att.checkOutTime
            ? {
                time: att.checkOutTime,
                latitude: 28.53551,
                longitude: 77.39103,
                accuracyMeters: 7,
                distanceMeters: 5.1,
                withinGeofence: true,
                selfieUrl: att.employee.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
                faceMatchConfidence: 99.1,
                faceMatched: true,
                verificationMethod: "REKOGNITION",
                status: "SUCCESS",
              }
            : null,
          durationMinutes: att.duration,
          status: att.status,
        },
        { upsert: true }
      );
    }
    console.log(`  ✓ Today's Attendance punches seeded for 6 employees.`);

    // 6. Seed Approved Leave for Kavita Reddy
    const kavita = seededEmployees[7];
    if (kavita?._id) {
      await Leave.findOneAndUpdate(
        { organizationId: orgId, employeeId: kavita._id, startDate: todayStr },
        {
          organizationId: orgId,
          employeeId: kavita._id,
          employeeName: `${kavita.firstName} ${kavita.lastName}`,
          employeeEmail: kavita.email,
          department: kavita.department,
          avatar: kavita.avatar,
          type: "Casual Leave",
          dayType: "FULL_DAY",
          startDate: todayStr,
          endDate: todayStr,
          totalDays: 1,
          reason: "Family event / out of station travel",
          status: "APPROVED",
        },
        { upsert: true }
      );
      console.log(`  ✓ Sample Approved Leave seeded for Kavita Reddy.`);
    }
  }

  console.log("\n🎉 ALL DUMMY TEST DATA SEEDED SUCCESSFULLY!");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});

