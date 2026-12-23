"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Users,
  KeyRound,
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Eye,
  EyeOff,
  X,
  ShieldCheck,
} from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import { formatDateVN } from "@/lib/format";

interface MeUser {
  id: string;
  clubId: string;
  clubName: string;
  email: string;
  fullName: string;
  role: "super_admin" | "admin" | "coach";
}

interface ClubItem {
  id: string;
  name: string;
  code: string;
  address: string | null;
  phone: string | null;
  bankInfo: string | null;
  status: string;
  createdAt: string;
  studentCount: number;
  userCount: number;
  bioSlug: string | null;
}

interface UserItem {
  id: string;
  clubId: string;
  clubName: string;
  clubCode: string;
  email: string;
  fullName: string;
  role: string;
  createdAt: string;
}

const ROLE_BADGE: Record<string, { label: string; cls: string }> = {
  super_admin: {
    label: "Super Admin",
    cls: "bg-red-100 text-red-700 border-red-200",
  },
  admin: {
    label: "Admin CLB",
    cls: "bg-blue-100 text-blue-700 border-blue-200",
  },
  coach: {
    label: "HLV",
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export default function AccountsPage() {
  const toast = useToast();
  const [me, setMe] = useState<MeUser | null>(null);
  const [tab, setTab] = useState<"clubs" | "users" | "password">("clubs");
  const [clubs, setClubs] = useState<ClubItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [clubFilter, setClubFilter] = useState("");
  const [loading, setLoading] = useState(true);

  // Create Club Modal
  const [createClubOpen, setCreateClubOpen] = useState(false);
  const [clubForm, setClubForm] = useState({
    name: "",
    code: "",
    address: "",
    phone: "",
    bank_info: "",
    bio_slug: "",
    createAdmin: true,
    admin_full_name: "",
    admin_email: "",
    admin_password: "",
  });
  const [showClubAdminPass, setShowClubAdminPass] = useState(false);
  const [savingClub, setSavingClub] = useState(false);

  // Edit Club Modal
  const [editingClub, setEditingClub] = useState<ClubItem | null>(null);
  const [editClubForm, setEditClubForm] = useState({
    name: "",
    address: "",
    phone: "",
    bank_info: "",
    status: "active",
  });

  // Create / Edit User Modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [userForm, setUserForm] = useState({
    email: "",
    full_name: "",
    password: "",
    role: "admin",
    club_id: "",
  });
  const [showUserPass, setShowUserPass] = useState(false);
  const [savingUser, setSavingUser] = useState(false);

  // Change own password
  const [pwForm, setPwForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const meRes = await fetch("/api/auth/me");
      const meJson = (await meRes.json()) as { user?: MeUser };
      if (!meJson.user) return;
      const currentUser = meJson.user;
      setMe(currentUser);

      if (currentUser.role === "coach") {
        setTab("password");
        setLoading(false);
        return;
      }

      const [clubsRes, usersRes] = await Promise.all([
        fetch("/api/clubs"),
        fetch("/api/users"),
      ]);
      const clubsJson = (await clubsRes.json()) as { clubs?: ClubItem[] };
      const usersJson = (await usersRes.json()) as { users?: UserItem[] };
      setClubs(clubsJson.clubs ?? []);
      setUsers(usersJson.users ?? []);
    } catch {
      toast.error("Không thể tải dữ liệu CLB & Tài khoản.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const isSuper = me?.role === "super_admin";
  const isAdmin = me?.role === "admin" || isSuper;

  async function handleCreateClub(e: React.FormEvent) {
    e.preventDefault();
    setSavingClub(true);
    try {
      const payload: Record<string, unknown> = {
        name: clubForm.name,
        code: clubForm.code,
        address: clubForm.address || null,
        phone: clubForm.phone || null,
        bank_info: clubForm.bank_info || null,
        bio_slug: clubForm.bio_slug || null,
      };
      if (clubForm.createAdmin) {
        payload.admin_full_name = clubForm.admin_full_name;
        payload.admin_email = clubForm.admin_email;
        payload.admin_password = clubForm.admin_password;
      }

      const res = await fetch("/api/clubs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Không thể tạo CLB mới.");
        return;
      }
      toast.success(
        clubForm.createAdmin
          ? `Đã tạo CLB "${clubForm.name}" cùng tài khoản Admin ${clubForm.admin_email}!`
          : `Đã tạo CLB "${clubForm.name}"!`
      );
      setCreateClubOpen(false);
      setClubForm({
        name: "",
        code: "",
        address: "",
        phone: "",
        bank_info: "",
        bio_slug: "",
        createAdmin: true,
        admin_full_name: "",
        admin_email: "",
        admin_password: "",
      });
      void loadAll();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSavingClub(false);
    }
  }

  async function handleUpdateClub(e: React.FormEvent) {
    e.preventDefault();
    if (!editingClub) return;
    setSavingClub(true);
    try {
      const res = await fetch(`/api/clubs/${editingClub.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editClubForm),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Cập nhật CLB thất bại.");
        return;
      }
      toast.success(`Đã cập nhật thông tin "${editClubForm.name}"`);
      setEditingClub(null);
      void loadAll();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSavingClub(false);
    }
  }

  async function handleDeleteClub(club: ClubItem) {
    if (
      !window.confirm(
        `Xóa câu lạc bộ "${club.name}" sẽ xóa toàn bộ học viên, tài khoản, học phí và Trang Bio của CLB này. Bạn có chắc chắn?`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/clubs/${club.id}`, { method: "DELETE" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Không thể xóa CLB.");
        return;
      }
      toast.success(`Đã xóa CLB "${club.name}"`);
      void loadAll();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    }
  }

  function openCreateUserModal() {
    setEditingUser(null);
    setUserForm({
      email: "",
      full_name: "",
      password: "",
      role: "admin",
      club_id: me?.clubId || clubs[0]?.id || "",
    });
    setShowUserPass(false);
    setUserModalOpen(true);
  }

  function openEditUserModal(u: UserItem) {
    setEditingUser(u);
    setUserForm({
      email: u.email,
      full_name: u.fullName,
      password: "",
      role: u.role,
      club_id: u.clubId,
    });
    setShowUserPass(false);
    setUserModalOpen(true);
  }

  async function handleSaveUser(e: React.FormEvent) {
    e.preventDefault();
    setSavingUser(true);
    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : "/api/users";
      const method = editingUser ? "PATCH" : "POST";
      const payload = editingUser
        ? {
            full_name: userForm.full_name,
            role: userForm.role,
            club_id: isSuper ? userForm.club_id : undefined,
            new_password: userForm.password || undefined,
          }
        : {
            email: userForm.email,
            full_name: userForm.full_name,
            password: userForm.password,
            role: userForm.role,
            club_id: isSuper ? userForm.club_id : undefined,
          };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Không thể lưu tài khoản.");
        return;
      }
      toast.success(
        editingUser
          ? `Đã cập nhật tài khoản ${editingUser.email}`
          : `Đã tạo tài khoản ${userForm.email}`
      );
      setUserModalOpen(false);
      void loadAll();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSavingUser(false);
    }
  }

  async function handleDeleteUser(u: UserItem) {
    if (!window.confirm(`Xóa tài khoản "${u.fullName}" (${u.email})?`)) return;
    try {
      const res = await fetch(`/api/users/${u.id}`, { method: "DELETE" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Không thể xóa tài khoản.");
        return;
      }
      toast.success(`Đã xóa tài khoản ${u.email}`);
      void loadAll();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm_password) {
      toast.error("Mật khẩu xác nhận không khớp.");
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: pwForm.current_password,
          new_password: pwForm.new_password,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Không thể đổi mật khẩu.");
        return;
      }
      toast.success("Đổi mật khẩu thành công!");
      setPwForm({ current_password: "", new_password: "", confirm_password: "" });
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSavingPw(false);
    }
  }

  const filteredUsers = clubFilter
    ? users.filter((u) => u.clubId === clubFilter)
    : users;

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-slate-400">
        Đang tải dữ liệu quản trị...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* System KPI Strip for Super Admin */}
      {isSuper && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase">
              Tổng số CLB
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {clubs.length}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase">
              CLB đang hoạt động
            </p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              {clubs.filter((c) => c.status === "active").length}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase">
              Tài khoản Admin / HLV
            </p>
            <p className="text-2xl font-bold text-blue-600 mt-1">
              {users.length}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase">
              Tổng HV toàn hệ thống
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {clubs.reduce((sum, c) => sum + c.studentCount, 0)}
            </p>
          </div>
        </section>
      )}

      {/* Info Banner */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              {isSuper
                ? "Chế độ Quản trị Hệ thống (Multi-Club Super Admin)"
                : `Quản trị CLB: ${me?.clubName}`}
            </p>
            <p className="text-xs text-slate-500">
              {isSuper
                ? "Bạn tạo CLB mới và cấp tài khoản Admin cho từng CLB. Nghiệp vụ học viên, điểm danh, học phí & Bio do Admin từng CLB tự quản lý."
                : "Bạn đang quản lý dữ liệu độc lập của CLB mình."}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
          {isAdmin && (
            <>
              <button
                onClick={() => setTab("clubs")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  tab === "clubs"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Câu lạc bộ ({clubs.length})</span>
              </button>
              <button
                onClick={() => setTab("users")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  tab === "users"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Tài khoản ({users.length})</span>
              </button>
            </>
          )}
          <button
            onClick={() => setTab("password")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              tab === "password"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Đổi mật khẩu</span>
          </button>
        </div>
      </div>

      {/* TAB 1: CLUBS */}
      {tab === "clubs" && isAdmin && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-sm">
              {isSuper
                ? "Danh sách Câu lạc bộ trên hệ thống"
                : "Thông tin Câu lạc bộ của bạn"}
            </h3>
            {isSuper && (
              <button
                onClick={() => setCreateClubOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo Câu lạc bộ mới</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clubs.map((club) => (
              <div
                key={club.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-slate-900 text-base">
                          {club.name}
                        </h4>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[11px] font-semibold">
                          {club.code}
                        </span>
                      </div>
                      {club.address && (
                        <p className="text-xs text-slate-500 mt-1">
                          📍 {club.address}
                        </p>
                      )}
                      {club.phone && (
                        <p className="text-xs text-slate-500">
                          📞 {club.phone}
                        </p>
                      )}
                      {club.bankInfo && (
                        <p className="text-xs text-slate-500">
                          🏦 STK: {club.bankInfo}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                        club.status === "active"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {club.status === "active" ? "Hoạt động" : "Tạm khóa"}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2 text-xs text-slate-600">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200">
                      Học viên: <strong>{club.studentCount}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200">
                      Tài khoản quản trị: <strong>{club.userCount}</strong>
                    </span>
                    {club.bioSlug && (
                      <Link
                        href={`/bio/${club.bioSlug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-700 font-medium hover:bg-red-100"
                      >
                        <span>/bio/{club.bioSlug}</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    Tạo ngày {formatDateVN(club.createdAt)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setEditingClub(club);
                        setEditClubForm({
                          name: club.name,
                          address: club.address ?? "",
                          phone: club.phone ?? "",
                          bank_info: club.bankInfo ?? "",
                          status: club.status,
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-blue-600 hover:bg-blue-50 font-semibold cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Sửa</span>
                    </button>
                    {isSuper && club.id !== me?.clubId && (
                      <button
                        onClick={() => void handleDeleteClub(club)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-red-600 hover:bg-red-50 font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 2: USERS */}
      {tab === "users" && isAdmin && (
        <section className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap gap-3 items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <h3 className="font-bold text-slate-800 text-sm">
                Danh sách Tài khoản Admin &amp; HLV
              </h3>
              {isSuper && clubs.length > 1 && (
                <select
                  value={clubFilter}
                  onChange={(e) => setClubFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Tất cả CLB</option>
                  {clubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <button
              onClick={openCreateUserModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo tài khoản Admin / HLV</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Họ tên / Email</th>
                    <th className="px-4 py-3">Câu lạc bộ</th>
                    <th className="px-4 py-3">Vai trò</th>
                    <th className="px-4 py-3">Ngày tạo</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => {
                    const badge = ROLE_BADGE[u.role] ?? ROLE_BADGE.coach;
                    const isSelf = u.id === me?.id;
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">
                            {u.fullName}{" "}
                            {isSelf && (
                              <span className="text-[11px] font-medium text-emerald-600">
                                (Bạn)
                              </span>
                            )}
                          </p>
                          <p className="text-xs font-mono text-slate-400">
                            {u.email}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-slate-700 text-xs font-medium">
                          {u.clubName}{" "}
                          <span className="text-slate-400 font-mono">
                            ({u.clubCode})
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateVN(u.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                          <button
                            onClick={() => openEditUserModal(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg text-blue-600 hover:bg-blue-50 font-medium cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Sửa / Đổi MK</span>
                          </button>
                          {!isSelf && (
                            <button
                              onClick={() => void handleDeleteUser(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg text-red-600 hover:bg-red-50 font-medium cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Xóa</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: CHANGE MY PASSWORD */}
      {tab === "password" && (
        <section className="bg-white rounded-xl border border-slate-200 p-6 max-w-lg shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-900">
              Đổi mật khẩu tài khoản của bạn
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tài khoản: <strong className="font-mono">{me?.email}</strong>
            </p>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Mật khẩu hiện tại *
              </label>
              <input
                type={showPw ? "text" : "password"}
                required
                value={pwForm.current_password}
                onChange={(e) =>
                  setPwForm({ ...pwForm, current_password: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Mật khẩu mới (tối thiểu 6 ký tự) *
              </label>
              <input
                type={showPw ? "text" : "password"}
                required
                minLength={6}
                value={pwForm.new_password}
                onChange={(e) =>
                  setPwForm({ ...pwForm, new_password: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nhập lại mật khẩu mới *
              </label>
              <input
                type={showPw ? "text" : "password"}
                required
                minLength={6}
                value={pwForm.confirm_password}
                onChange={(e) =>
                  setPwForm({ ...pwForm, confirm_password: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={showPw}
                onChange={(e) => setShowPw(e.target.checked)}
                className="accent-red-600"
              />
              <span>Hiển thị mật khẩu</span>
            </label>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingPw}
                className="px-5 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {savingPw ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* MODAL: CREATE CLUB */}
      {createClubOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                Tạo Câu lạc bộ mới (độc lập dữ liệu)
              </h3>
              <button
                onClick={() => setCreateClubOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateClub}
              className="p-6 overflow-y-auto space-y-4 text-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tên Câu lạc bộ *
                  </label>
                  <input
                    required
                    value={clubForm.name}
                    onChange={(e) =>
                      setClubForm({ ...clubForm, name: e.target.value })
                    }
                    placeholder="VD: CLB Karate ĐH Kinh Tế"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Mã CLB (không dấu, duy nhất) *
                  </label>
                  <input
                    required
                    value={clubForm.code}
                    onChange={(e) =>
                      setClubForm({ ...clubForm, code: e.target.value })
                    }
                    placeholder="VD: UEHDOJO"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono uppercase text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Đường dẫn Trang Bio (tùy chọn)
                  </label>
                  <input
                    value={clubForm.bio_slug}
                    onChange={(e) =>
                      setClubForm({ ...clubForm, bio_slug: e.target.value })
                    }
                    placeholder="VD: clb-kinh-te"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    SĐT Hotline CLB
                  </label>
                  <input
                    value={clubForm.phone}
                    onChange={(e) =>
                      setClubForm({ ...clubForm, phone: e.target.value })
                    }
                    placeholder="0909 000 111"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Địa chỉ sân tập
                  </label>
                  <input
                    value={clubForm.address}
                    onChange={(e) =>
                      setClubForm({ ...clubForm, address: e.target.value })
                    }
                    placeholder="VD: Cơ sở B - ĐH Kinh Tế, Q.10"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Thông tin STK ngân hàng (dùng nhắc học phí Zalo)
                  </label>
                  <input
                    value={clubForm.bank_info}
                    onChange={(e) =>
                      setClubForm({ ...clubForm, bank_info: e.target.value })
                    }
                    placeholder="VD: Techcombank 1903xxx - Chu Nhiem CLB"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clubForm.createAdmin}
                    onChange={(e) =>
                      setClubForm({
                        ...clubForm,
                        createAdmin: e.target.checked,
                      })
                    }
                    className="accent-red-600"
                  />
                  <span>Tạo luôn tài khoản Admin đầu tiên cho CLB này</span>
                </label>

                {clubForm.createAdmin && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Họ tên Admin / Chủ nhiệm CLB *
                      </label>
                      <input
                        required
                        value={clubForm.admin_full_name}
                        onChange={(e) =>
                          setClubForm({
                            ...clubForm,
                            admin_full_name: e.target.value,
                          })
                        }
                        placeholder="VD: HLV Lê Văn An"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Email đăng nhập *
                      </label>
                      <input
                        type="email"
                        required
                        value={clubForm.admin_email}
                        onChange={(e) =>
                          setClubForm({
                            ...clubForm,
                            admin_email: e.target.value,
                          })
                        }
                        placeholder="clb3@dojomaster.vn"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Mật khẩu (tối thiểu 6 ký tự) *
                      </label>
                      <div className="relative">
                        <input
                          type={showClubAdminPass ? "text" : "password"}
                          required
                          minLength={6}
                          value={clubForm.admin_password}
                          onChange={(e) =>
                            setClubForm({
                              ...clubForm,
                              admin_password: e.target.value,
                            })
                          }
                          placeholder="••••••••"
                          className="w-full px-3 pr-10 py-2 bg-white border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowClubAdminPass((prev) => !prev)
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showClubAdminPass ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateClubOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingClub}
                  className="px-5 py-2 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                >
                  {savingClub ? "Đang tạo..." : "Tạo Câu lạc bộ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT CLUB */}
      {editingClub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={handleUpdateClub}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 text-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                Cập nhật Câu lạc bộ ({editingClub.code})
              </h3>
              <button
                type="button"
                onClick={() => setEditingClub(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tên Câu lạc bộ *
              </label>
              <input
                required
                value={editClubForm.name}
                onChange={(e) =>
                  setEditClubForm({ ...editClubForm, name: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Địa chỉ sân tập
              </label>
              <input
                value={editClubForm.address}
                onChange={(e) =>
                  setEditClubForm({ ...editClubForm, address: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Hotline CLB
              </label>
              <input
                value={editClubForm.phone}
                onChange={(e) =>
                  setEditClubForm({ ...editClubForm, phone: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Thông tin STK (Zalo nhắc học phí)
              </label>
              <input
                value={editClubForm.bank_info}
                onChange={(e) =>
                  setEditClubForm({
                    ...editClubForm,
                    bank_info: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            {isSuper && editingClub.id !== me?.clubId && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Trạng thái
                </label>
                <select
                  value={editClubForm.status}
                  onChange={(e) =>
                    setEditClubForm({ ...editClubForm, status: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="active">Đang hoạt động</option>
                  <option value="inactive">Tạm khóa đăng nhập</option>
                </select>
              </div>
            )}
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingClub(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingClub}
                className="px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {savingClub ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CREATE / EDIT USER */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={handleSaveUser}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 text-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                {editingUser
                  ? "Cập nhật Tài khoản / Đặt lại Mật khẩu"
                  : "Tạo tài khoản Admin / HLV mới"}
              </h3>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Họ và tên *
              </label>
              <input
                required
                value={userForm.full_name}
                onChange={(e) =>
                  setUserForm({ ...userForm, full_name: e.target.value })
                }
                placeholder="VD: HLV Nguyễn Văn B"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Email đăng nhập *
              </label>
              <input
                type="email"
                required
                disabled={Boolean(editingUser)}
                value={userForm.email}
                onChange={(e) =>
                  setUserForm({ ...userForm, email: e.target.value })
                }
                placeholder="hlv@dojomaster.vn"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            {isSuper && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Thuộc Câu lạc bộ *
                </label>
                <select
                  required
                  value={userForm.club_id}
                  onChange={(e) =>
                    setUserForm({ ...userForm, club_id: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {clubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Vai trò *
              </label>
              <select
                value={userForm.role}
                onChange={(e) =>
                  setUserForm({ ...userForm, role: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="admin">
                  Admin CLB (Toàn quyền trong CLB + tạo HLV)
                </option>
                <option value="coach">
                  HLV (Quản lý học viên, điểm danh, học phí, đai, Bio)
                </option>
                {isSuper && (
                  <option value="super_admin">
                    Super Admin (Toàn quyền quản lý mọi CLB)
                  </option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {editingUser
                  ? "Đặt mật khẩu mới (để trống nếu không đổi)"
                  : "Mật khẩu (tối thiểu 6 ký tự) *"}
              </label>
              <div className="relative">
                <input
                  type={showUserPass ? "text" : "password"}
                  required={!editingUser}
                  minLength={userForm.password ? 6 : undefined}
                  value={userForm.password}
                  onChange={(e) =>
                    setUserForm({ ...userForm, password: e.target.value })
                  }
                  placeholder="••••••••"
                  className="w-full px-3 pr-10 py-2 border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setShowUserPass((prev) => !prev)}
                  aria-label={showUserPass ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showUserPass ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingUser}
                className="px-5 py-2 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {savingUser
                  ? "Đang lưu..."
                  : editingUser
                    ? "Lưu thay đổi"
                    : "Tạo tài khoản"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
