const ROLE_ACCESS = {
  Admin: ["dashboard", "users", "patients", "doctors", "medicines", "appointments", "prescriptions"],
  Doctor: ["dashboard", "patients", "appointments", "prescriptions"],
  Pharmacist: ["dashboard", "medicines", "prescriptions"],
  Receptionist: ["dashboard", "patients", "appointments"]
};

export function getAllowedSections(role) {
  return ROLE_ACCESS[role] || [];
}

export function canAccessSection(role, section) {
  return getAllowedSections(role).includes(section);
}

