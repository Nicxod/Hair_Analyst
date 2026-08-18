import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://ehhhkbvzbhdfpghbsrwj.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_W6V1Txbf45H_arfwHu4D5g_pcoNG63L';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Upload an image file or base64 data to Supabase Storage 'hair-photos' bucket.
 * Returns public URL or data URL as fallback.
 */
export async function uploadImageToSupabase(fileOrDataUrl, pathName) {
  try {
    if (!fileOrDataUrl) return '';
    
    // If already a remote HTTP URL
    if (typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('http')) {
      return fileOrDataUrl;
    }

    let fileToUpload;
    if (typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:image')) {
      // Convert base64 data URL to Blob
      const res = await fetch(fileOrDataUrl);
      const blob = await res.blob();
      fileToUpload = new File([blob], `${pathName}.jpg`, { type: 'image/jpeg' });
    } else {
      fileToUpload = fileOrDataUrl;
    }

    const filename = `${Date.now()}_${pathName}_${Math.random().toString(36).substring(7)}.jpg`;
    
    const { data, error } = await supabase.storage
      .from('hair-photos')
      .upload(filename, fileToUpload, {
        cacheControl: '3600',
        upsert: true
      });

    if (error) {
      console.warn('Supabase storage upload fallback:', error.message);
      // Fallback: return base64 string if bucket RLS restricts upload
      return typeof fileOrDataUrl === 'string' ? fileOrDataUrl : URL.createObjectURL(fileToUpload);
    }

    const { data: publicUrlData } = supabase.storage
      .from('hair-photos')
      .getPublicUrl(data.path);

    return publicUrlData.publicUrl;
  } catch (err) {
    console.error('Error uploading image to Supabase:', err);
    return typeof fileOrDataUrl === 'string' ? fileOrDataUrl : '';
  }
}

/**
 * Save complete hair analysis and recommendations into Supabase DB
 */
export async function saveAnalysisToDatabase({
  gender,
  frontImageUrl,
  leftImageUrl,
  rightImageUrl,
  tiedHairImageUrl,
  hairDescription,
  aiResults
}) {
  try {
    // 1. Insert into public.analyses
    const { data: analysisRecord, error: analysisErr } = await supabase
      .from('analyses')
      .insert({
        gender: gender || 'unspecified',
        front_image_url: frontImageUrl || '',
        left_image_url: leftImageUrl || '',
        right_image_url: rightImageUrl || '',
        tied_hair_image_url: tiedHairImageUrl || '',
        hair_description: hairDescription || '',
        face_shape: aiResults.face_shape || 'Oval',
        jawline_type: aiResults.jawline_type || 'Strong Jawline',
        hair_type: aiResults.hair_type || 'Thick Hair',
        best_features: aiResults.best_features || [],
        hair_guide: aiResults.hair_guide || {},
        quick_tips: aiResults.quick_tips || [],
        key_takeaway: aiResults.key_takeaway || ''
      })
      .select()
      .single();

    if (analysisErr) throw analysisErr;

    const analysisId = analysisRecord.id;

    // 2. Prepare recommendation records
    const recsToInsert = [];

    // Best Matches
    (aiResults.best_matches || []).forEach(item => {
      recsToInsert.push({
        analysis_id: analysisId,
        category: 'best_match',
        style_name: item.name,
        preview_image_url: item.preview_image_url || '',
        min_hair_length: item.min_length || '8 - 12 cm',
        needs_perming: item.needs_perm || false,
        perming_details: item.perm_details || 'Tidak wajib',
        styling_method: item.styling_guide || '',
        why_recommended_or_avoided: item.why_recommended || ''
      });
    });

    // Good Alternatives
    (aiResults.good_alternatives || []).forEach(item => {
      recsToInsert.push({
        analysis_id: analysisId,
        category: 'good_alternative',
        style_name: item.name,
        preview_image_url: item.preview_image_url || '',
        min_hair_length: item.min_length || '7 - 10 cm',
        needs_perming: item.needs_perm || false,
        perming_details: item.perm_details || 'Tidak wajib',
        styling_method: item.styling_guide || '',
        why_recommended_or_avoided: item.why_recommended || ''
      });
    });

    // Avoid
    (aiResults.avoid || []).forEach(item => {
      recsToInsert.push({
        analysis_id: analysisId,
        category: 'avoid',
        style_name: item.name,
        preview_image_url: item.preview_image_url || '',
        min_hair_length: item.min_length || '-',
        needs_perming: item.needs_perm || false,
        perming_details: item.perm_details || '-',
        styling_method: item.styling_guide || '-',
        why_recommended_or_avoided: item.why_avoided || ''
      });
    });

    if (recsToInsert.length > 0) {
      const { error: recsErr } = await supabase
        .from('recommendations')
        .insert(recsToInsert);
      if (recsErr) console.warn('Error inserting recommendations:', recsErr);
    }

    return { success: true, id: analysisId };
  } catch (err) {
    console.error('Failed to save analysis to database:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Fetch past saved analyses from Supabase DB
 */
export async function getAnalysisHistory() {
  try {
    const { data, error } = await supabase
      .from('analyses')
      .select('*, recommendations(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('Failed to fetch analysis history:', err);
    return [];
  }
}
