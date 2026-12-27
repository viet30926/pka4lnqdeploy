-- Tên môn viết hoa đồng nhất. OR IGNORE: không lỗi nếu giáo viên đã có môn khác trùng đúng tên mới.
UPDATE OR IGNORE subjects SET name = 'Ngữ Văn' WHERE id = 'sub_van';
UPDATE OR IGNORE subjects SET name = 'Vật Lí' WHERE id = 'sub_ly';
UPDATE OR IGNORE subjects SET name = 'Hoá Học' WHERE id = 'sub_hoa';
UPDATE OR IGNORE subjects SET name = 'Lịch Sử' WHERE id = 'sub_su';
