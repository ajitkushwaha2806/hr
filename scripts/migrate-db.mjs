import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(path.join(process.cwd(), "package.json"));
const mongoose = require("mongoose");

for (const envFile of [".env.local", ".env"]) {
  const p = path.join(process.cwd(), envFile);
  if (fs.existsSync(p)) {
    for (const line of fs.readFileSync(p, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
      }
    }
  }
}

const DEFAULT_LOGO = "/assets/icons/hrbook-logo.png?v=2";
const STALE_LOGOS = new Set(["", "/assets/icons/logo.png", "/assets/icons/hrbook-logo.png"]);

const KNOWN_USER_ORG_MAP = {
  "support@kravy.in": "org_3L2LmmZS74BLBUymC42u492Eoma",
  "vishalkushwaha@magicscale.in": "org_3L6eLUB9DWf3qlObSS7OLztwYGb",
  "vishalkushwaha@magicscale.co.in": "org_3L6eLUB9DWf3qlObSS7OLztwYGb",
  "test@truehr.com": "org_3L0wUsJCbq5uTS53mSyKBwchyr9",
  "kunwarvivek955@gmail.com": "org_3MNBNInEc3yMfBF4NV4Eyr7500q",
  "vishalkushwaha008855@gmail.com": "org_3MQZLSiDYXhmOIcO2oGEphymBD5",
};

function toSlug(str) {
  return (
    String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "default-org"
  );
}

function toMembershipRole(role) {
  const r = String(role || "").toLowerCase();
  return r === "org:admin" || r === "admin" || r === "super_admin" || r === "hr_admin" || r.includes("admin")
    ? "org:admin"
    : "org:member";
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is missing");
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;
  console.log(`Connected to MongoDB database: ${db.databaseName}`);

  const orgsCol = db.collection("organizations");
  const locsCol = db.collection("officelocations");
  const usersCol = db.collection("users");
  const empsCol = db.collection("employees");

  // 1. Migrate Organizations & OfficeLocations
  const existingOrgs = await orgsCol.find({}).toArray();
  const orgMap = new Map(existingOrgs.map((o) => [o.orgId, o]));
  const locs = await locsCol.find({}).toArray();

  let orgsCreated = 0;
  let orgsUpdated = 0;
  let locsUpdated = 0;

  for (const loc of locs) {
    const orgId = loc.organizationId;
    if (!orgId) continue;

    let org = orgMap.get(orgId);
    if (!org) {
      const name = String(loc.companyName || "").trim() || `Workspace ${orgId.slice(-6)}`;
      const newOrg = {
        orgId,
        name,
        slug: toSlug(name),
        logo: STALE_LOGOS.has(loc.companyLogo || "") ? DEFAULT_LOGO : loc.companyLogo,
        email: String(loc.companyEmail || "").toLowerCase().trim(),
        phone: String(loc.companyPhone || "").trim(),
        website: String(loc.companyWebsite || "").trim(),
        address: String(loc.companyAddress || loc.address || "").trim(),
        isActive: true,
        createdAt: loc.createdAt || new Date(),
        updatedAt: new Date(),
      };
      await orgsCol.insertOne(newOrg);
      org = newOrg;
      orgMap.set(orgId, newOrg);
      orgsCreated++;
    } else {
      const orgUpdates = {};
      if (!org.logo || STALE_LOGOS.has(org.logo)) {
        orgUpdates.logo = DEFAULT_LOGO;
      }
      if (!org.slug || org.slug === "default-org") {
        orgUpdates.slug = toSlug(org.name);
      }
      if (org.isActive === undefined) {
        orgUpdates.isActive = true;
      }
      if (Object.keys(orgUpdates).length > 0) {
        orgUpdates.updatedAt = new Date();
        await orgsCol.updateOne({ _id: org._id }, { $set: orgUpdates });
        Object.assign(org, orgUpdates);
        orgsUpdated++;
      }
    }

    const locUpdates = {};
    if (!Array.isArray(loc.weeklyOffDays) || loc.weeklyOffDays.length === 0) {
      locUpdates.weeklyOffDays = ["Saturday", "Sunday"];
    }
    if (!loc.companyLogo || STALE_LOGOS.has(loc.companyLogo)) {
      locUpdates.companyLogo = org.logo || DEFAULT_LOGO;
    }
    if (!loc.companyName && org.name) {
      locUpdates.companyName = org.name;
    }
    if (Object.keys(locUpdates).length > 0) {
      locUpdates.updatedAt = new Date();
      await locsCol.updateOne({ _id: loc._id }, { $set: locUpdates });
      locsUpdated++;
    }
  }

  // 2. Load Employees & Build Lookups
  const allEmployees = await empsCol.find({}).toArray();
  const empById = new Map(allEmployees.map((e) => [String(e._id), e]));
  const empByClerk = new Map();
  const empByEmail = new Map();
  for (const e of allEmployees) {
    if (e.clerkId) empByClerk.set(e.clerkId, e);
    if (e.email) empByEmail.set(String(e.email).toLowerCase().trim(), e);
  }

  // 3. Migrate Users
  const allUsers = await usersCol.find({}).toArray();
  let usersUpdated = 0;

  for (const u of allUsers) {
    const email = String(u.email || "").toLowerCase().trim();
    const matchedEmp =
      (u.employeeProfile && empById.get(String(u.employeeProfile))) ||
      (u.clerkId && empByClerk.get(u.clerkId)) ||
      (email && empByEmail.get(email)) ||
      null;

    let orgId = u.organizationId || matchedEmp?.organizationId || KNOWN_USER_ORG_MAP[email] || null;
    if (!orgId && email.endsWith("@kravy.in")) {
      orgId = "org_3L2LmmZS74BLBUymC42u492Eoma";
    } else if (!orgId && (email.endsWith("@magicscale.in") || email.endsWith("@magicscale.co.in"))) {
      orgId = "org_3L6eLUB9DWf3qlObSS7OLztwYGb";
    }

    const userUpdates = {};
    if (email && u.email !== email) {
      userUpdates.email = email;
    }
    if (orgId && u.organizationId !== orgId) {
      userUpdates.organizationId = orgId;
    }
    if (!u.employeeProfile && matchedEmp?._id) {
      userUpdates.employeeProfile = matchedEmp._id;
    }
    if (u.emailVerified === undefined || u.emailVerified === null) {
      userUpdates.emailVerified = true;
    }
    if (!Array.isArray(u.authProviders) || u.authProviders.length === 0) {
      const providers = [];
      if (u.passwordHash) providers.push("password");
      if (u.googleId) providers.push("google");
      if (providers.length === 0) providers.push("otp");
      userUpdates.authProviders = providers;
    }

    const existingMemberships = Array.isArray(u.memberships) ? [...u.memberships] : [];
    const targetOrgs = new Set();
    if (orgId) targetOrgs.add(orgId);
    if (matchedEmp?.organizationId) targetOrgs.add(matchedEmp.organizationId);

    let membershipsChanged = !Array.isArray(u.memberships);
    for (const mOrgId of targetOrgs) {
      const exists = existingMemberships.some((m) => m.organizationId === mOrgId);
      if (!exists) {
        const empForOrg = matchedEmp?.organizationId === mOrgId ? matchedEmp._id : null;
        existingMemberships.push({
          organizationId: mOrgId,
          role: toMembershipRole(u.role),
          employeeProfile: empForOrg || u.employeeProfile || null,
          joinedAt: u.createdAt || new Date(),
        });
        membershipsChanged = true;
      }
    }

    if (membershipsChanged) {
      userUpdates.memberships = existingMemberships;
    }

    if (Object.keys(userUpdates).length > 0) {
      userUpdates.updatedAt = new Date();
      await usersCol.updateOne({ _id: u._id }, { $set: userUpdates });
      usersUpdated++;
    }
  }

  // 4. Migrate Employees (ensure email lowercase, clerkId linked to User, defaults present)
  const refreshedUsers = await usersCol.find({}).toArray();
  const userByEmpId = new Map();
  const userByEmail = new Map();
  for (const u of refreshedUsers) {
    if (u.employeeProfile) userByEmpId.set(String(u.employeeProfile), u);
    if (u.email) userByEmail.set(String(u.email).toLowerCase().trim(), u);
  }

  let empsUpdated = 0;
  for (const e of allEmployees) {
    const empUpdates = {};
    const email = String(e.email || "").toLowerCase().trim();
    if (email && e.email !== email) {
      empUpdates.email = email;
    }
    const linkedUser = userByEmpId.get(String(e._id)) || (email && userByEmail.get(email)) || null;
    if (!e.clerkId && linkedUser) {
      empUpdates.clerkId = linkedUser.clerkId || String(linkedUser._id);
    }
    if (e.monthlyCasualLeavesQuota === undefined || e.monthlyCasualLeavesQuota === null) {
      empUpdates.monthlyCasualLeavesQuota = 4;
    }
    if (!e.status) {
      empUpdates.status = "Active";
    }
    if (Object.keys(empUpdates).length > 0) {
      empUpdates.updatedAt = new Date();
      await empsCol.updateOne({ _id: e._id }, { $set: empUpdates });
      empsUpdated++;
    }
  }

  // Post-migration verification summary
  const remainingUsersNoOrg = await usersCol.countDocuments({
    $or: [{ organizationId: null }, { organizationId: { $exists: false } }, { organizationId: "" }],
  });
  const remainingUsersNoMemberships = await usersCol.countDocuments({
    $or: [{ memberships: { $exists: false } }, { memberships: { $size: 0 } }],
  });

  console.log("\n=== MIGRATION SUMMARY ===");
  console.log(`Organizations created: ${orgsCreated}, updated: ${orgsUpdated}, total: ${await orgsCol.countDocuments()}`);
  console.log(`OfficeLocations updated: ${locsUpdated}, total: ${await locsCol.countDocuments()}`);
  console.log(`Users updated: ${usersUpdated}, total: ${await usersCol.countDocuments()}`);
  console.log(`Employees updated: ${empsUpdated}, total: ${await empsCol.countDocuments()}`);
  console.log(`Remaining users without organizationId: ${remainingUsersNoOrg}`);
  console.log(`Remaining users without memberships: ${remainingUsersNoMemberships}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
