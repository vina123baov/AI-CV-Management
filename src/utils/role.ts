export const ROLE_MAP: Record<number, { name: string; color: string }> = {
  1: { name: "Admin", color: "bg-blue-100 text-blue-700" },       
  2: { name: "User", color: "bg-green-100 text-green-700" },      
  3: { name: "HR", color: "bg-yellow-100 text-yellow-700" },      
  4: { name: "Interviewer", color: "bg-purple-100 text-purple-700" }, 
};

export const getRoleInfo = (roleId?: string | number | null) => {
  const id = typeof roleId === "string" ? parseInt(roleId) : roleId;
  if (!id || !ROLE_MAP[id])
    return { name: "Chưa xác định", color: "bg-gray-100 text-gray-700" };
  return ROLE_MAP[id];
};
