-- Nouvelle pièce : jupe plissée en laine, ajoutée au catalogue (aussi proposée dans l'essayage).
-- Contenu fictif : prix et tailles à vérifier avant mise en ligne.

INSERT INTO products
  (id, category, name_en, name_ar, desc_en, desc_ar, price_cents, sizes, tag, image_front, image_detail, position)
VALUES
  ('pleated-skirt', 'Skirts', 'Pleated Wool Midi Skirt', 'تنورة صوف مطوية متوسطة الطول',
   'Bordeaux wool crepe, sun-pleated, mid-calf length.', 'كريب صوف بلون البوردو، مطوي بالشمس، بطول منتصف الساق.',
   84000, '["XS","S","M","L"]', 'New',
   '/images/pieces/pleated-skirt.jpg',
   '/images/pieces/pleated-skirt.jpg', 9);
