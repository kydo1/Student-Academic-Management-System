const { z } = require('zod');

const idParam = z.object({ id: z.coerce.number().int().positive({ message: 'ID không hợp lệ' }) });

const requiredText = (label, max = 150) =>
  z.string({ required_error: `${label} là bắt buộc`, invalid_type_error: `${label} phải là chuỗi` })
    .trim()
    .min(1, `${label} là bắt buộc`)
    .max(max, `${label} tối đa ${max} ký tự`);

const optionalText = (max = 255) => z.string().trim().max(max, `Tối đa ${max} ký tự`).optional();

const code = (label) => requiredText(label, 20).transform((value) => value.toUpperCase());

const foreignId = (label) =>
  z.coerce.number({ invalid_type_error: `${label} không hợp lệ` }).int().positive(`${label} là bắt buộc`);

const dateString = (label) =>
  z.string({ required_error: `${label} là bắt buộc` }).regex(/^\d{4}-\d{2}-\d{2}$/, `${label} phải có dạng YYYY-MM-DD`);

module.exports = { z, idParam, requiredText, optionalText, code, foreignId, dateString };
