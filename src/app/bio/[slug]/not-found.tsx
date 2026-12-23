import Link from "next/link";

export default function BioNotFound() {
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8 max-w-sm w-full text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-red-600 text-white font-bold text-2xl flex items-center justify-center">
          武
        </div>
        <h1 className="text-lg font-bold text-slate-900">
          Không tìm thấy Trang Bio
        </h1>
        <p className="text-sm text-slate-500">
          Đường dẫn trang Bio võ đường không tồn tại hoặc đang ở chế độ tạm ẩn.
        </p>
        <Link
          href="/bio/vo-duong"
          className="inline-block px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
        >
          Xem trang Bio mẫu
        </Link>
      </div>
    </div>
  );
}
