import prisma from "../utils/prisma";

export default defineEventHandler(async (event) => {
  try {
    return await prisma.employee.findMany();
  } catch (error) {
    throw createError({
      statusCode: 500,
      statusMessage: "Gagal ambil data dari MySQL",
    });
  }
});
