import prisma from "../utils/prisma";

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const id = Number(query.id);

  if (!id || isNaN(id)) {
    throw createError({
      statusCode: 400,
      statusMessage: "Parameter 'id' harus berupa angka yang valid",
    });
  }

  try {
    await prisma.employee.delete({
      where: { id },
    });

    return { message: `Karyawan dengan ID ${id} berhasil dihapus` };
  } catch (error: any) {
    if (error.code === "P2025") {
      throw createError({
        statusCode: 404,
        statusMessage: "Karyawan tidak ditemukan",
      });
    }
    throw createError({
      statusCode: 500,
      statusMessage: "Gagal menghapus data karyawan",
    });
  }
});
