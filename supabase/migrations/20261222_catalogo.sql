-- ============================================================
-- CATÁLOGO DE PRODUCTOS
-- Se puede ejecutar más de una vez sin romper nada.
-- El catálogo queda APAGADO hasta que se active desde el panel.
-- ============================================================

CREATE TABLE IF NOT EXISTS products (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  description   TEXT,
  category      TEXT,
  presentation  TEXT,
  price         NUMERIC(12, 2) CHECK (price IS NULL OR price >= 0),
  images        TEXT[] NOT NULL DEFAULT '{}',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  in_stock      BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE products IS 'Productos del catálogo (consulta por WhatsApp)';
COMMENT ON COLUMN products.presentation IS 'Tamaño o presentación, ej: 100 ml';
COMMENT ON COLUMN products.price IS 'Precio en ARS. NULL = se muestra "Consultar precio"';
COMMENT ON COLUMN products.images IS 'Nombres de archivo en el bucket productos. La primera es la portada';

CREATE INDEX IF NOT EXISTS idx_products_active ON products (is_active, created_at DESC);

DROP TRIGGER IF EXISTS trigger_products_updated_at ON products;
CREATE TRIGGER trigger_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Lectura pública solo de lo visible. Las altas y cambios pasan por la API
-- del panel (service_role), por eso no hay política de escritura.
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "products_public_read" ON products;
CREATE POLICY "products_public_read"
  ON products FOR SELECT
  USING (is_active = TRUE);

-- Fotos de los productos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('productos', 'productos', TRUE, 4194304, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Configuración del catálogo
INSERT INTO site_settings (setting_key, setting_value, setting_group) VALUES
  ('catalog_enabled', 'false', 'catalog'),
  ('catalog_text', 'Los productos que uso y recomiendo. Consultame por WhatsApp.', 'catalog')
ON CONFLICT (setting_key) DO NOTHING;
