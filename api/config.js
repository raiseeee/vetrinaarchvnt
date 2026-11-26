// Configurazione per il database "VintageBusinessOS".
module.exports = {
  // Stati di items.status da MOSTRARE in vetrina.
  // Per mostrare tutto aggiungi anche 'da_controllare': ['pronto', 'da_controllare']
  mostra: ['pronto'],

  // Gli articoli con una riga nella tabella "sales" (venduti) vengono sempre nascosti.

  // Bucket di Supabase Storage dove sono le foto (item_photos.storage_path).
  bucket: process.env.SUPABASE_BUCKET || 'item-photos',
  bucketPubblico: process.env.SUPABASE_BUCKET_PUBLIC === 'true'
};
