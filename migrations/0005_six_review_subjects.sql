-- Chỉ còn 6 môn phúc khảo: Toán, Vật lí, Hoá học, Lịch sử, Tiếng Anh, Ngữ văn.
-- Môn khác đã có đơn đăng ký được giữ lại (ẩn) để không mất dữ liệu; môn chưa dùng thì xoá.
DELETE FROM exam_period_subjects
  WHERE subject_id NOT IN ('sub_toan', 'sub_ly', 'sub_hoa', 'sub_su', 'sub_anh', 'sub_van')
    AND NOT EXISTS (SELECT 1 FROM review_requests r WHERE r.period_id = exam_period_subjects.period_id AND r.subject_id = exam_period_subjects.subject_id);
DELETE FROM subjects
  WHERE id NOT IN ('sub_toan', 'sub_ly', 'sub_hoa', 'sub_su', 'sub_anh', 'sub_van')
    AND NOT EXISTS (SELECT 1 FROM review_requests r WHERE r.subject_id = subjects.id)
    AND NOT EXISTS (SELECT 1 FROM exam_period_subjects e WHERE e.subject_id = subjects.id);
UPDATE subjects SET is_active = CASE WHEN id IN ('sub_toan', 'sub_ly', 'sub_hoa', 'sub_su', 'sub_anh', 'sub_van') THEN 1 ELSE 0 END;
