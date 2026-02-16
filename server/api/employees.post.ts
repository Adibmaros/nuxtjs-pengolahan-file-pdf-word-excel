import prisma from "../utils/prisma";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  // Support both single object and array of objects
  const records: { name: string; email: string; role: string }[] = Array.isArray(body) ? body : [body];

  // Validate
  for (const rec of records) {
    if (!rec.name || !rec.email || !rec.role) {
      throw createError({
        statusCode: 400,
        statusMessage: "Setiap record harus memiliki name, email, dan role",
      });
    }
  }

  try {
    // Use createMany for batch, create for single
    if (records.length === 1) {
      const employee = await prisma.employee.create({
        data: records[0]!,
      });
      return employee;
    }

    // Batch insert - skip duplicates
    const result = await prisma.employee.createMany({
      data: records,
      skipDuplicates: true,
    });

    return { count: result.count, message: `${result.count} karyawan berhasil ditambahkan` };
  } catch (error: any) {
    // Handle unique constraint error (duplicate email)
    if (error.code === "P2002") {
      throw createError({
        statusCode: 409,
        statusMessage: "Email sudah terdaftar",
      });
    }
    throw createError({
      statusCode: 500,
      statusMessage: "Gagal menambahkan data karyawan",
    });
  }
});
