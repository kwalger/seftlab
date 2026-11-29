// Which structures the procedural body contains, and how they are grouped.
// Names here are lookup keys only: build-catalog.mjs resolves each one to its FMA concept id and
// English name from the BodyParts3D parts lists (CC BY 4.0), or, when a concept is missing there,
// from Wikidata (CC0, property P1402). Nothing is written to the app if a name cannot be resolved.
//
// Fields:
//   key     stable id used by the geometry code (components never see FMA ids directly)
//   en      exact English concept name to look up (lower case, as in the parts lists)
//   wd      English Wikidata label to try when `en` is not in the parts lists
//   system  lab system
//   parent  key of the parent concept (null = root)
//   sided   true: create a generic concept node `key` plus `key.R` and `key.L` meshes
//   group   true: concept node only, no mesh

const S = 'skeleton';
const M = 'muscles';
const C = 'cardiovascular';
const R = 'respiratory';
const D = 'digestive';
const U = 'urogenital';
const N = 'nervous';
const K = 'skin';

const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];

const entries = [
  // ── Skeleton ──────────────────────────────────────────────────────────────
  { key: 'skeletal_system', en: 'skeletal system', system: S, parent: null, group: true },
  { key: 'skull', en: 'skull', system: S, parent: 'skeletal_system', group: true },
  { key: 'frontal_bone', en: 'frontal bone', system: S, parent: 'skull' },
  { key: 'occipital_bone', en: 'occipital bone', system: S, parent: 'skull' },
  { key: 'parietal_bone', en: 'parietal bone', system: S, parent: 'skull', sided: true },
  { key: 'temporal_bone', en: 'temporal bone', system: S, parent: 'skull', sided: true },
  { key: 'zygomatic_bone', en: 'zygomatic bone', system: S, parent: 'skull', sided: true },
  { key: 'nasal_bone', en: 'nasal bone', system: S, parent: 'skull', sided: true },
  { key: 'maxilla', en: 'maxilla', system: S, parent: 'skull', sided: true },
  { key: 'mandible', en: 'mandible', system: S, parent: 'skull' },
  { key: 'hyoid', en: 'hyoid bone', system: S, parent: 'skeletal_system' },

  { key: 'vertebral_column', en: 'vertebral column', system: S, parent: 'skeletal_system', group: true },
  { key: 'cervical_vc', en: 'cervical vertebral column', system: S, parent: 'vertebral_column', group: true },
  { key: 'thoracic_vc', en: 'thoracic vertebral column', system: S, parent: 'vertebral_column', group: true },
  { key: 'lumbar_vc', en: 'lumbar vertebral column', system: S, parent: 'vertebral_column', group: true },
  { key: 'atlas', en: 'atlas', system: S, parent: 'cervical_vc' },
  { key: 'axis', en: 'axis', system: S, parent: 'cervical_vc' },
  ...[3, 4, 5, 6, 7].map((n) => ({ key: `c${n}`, en: `${ORD[n - 1]} cervical vertebra`, system: S, parent: 'cervical_vc' })),
  ...ORD.map((o, i) => ({ key: `t${i + 1}`, en: `${o} thoracic vertebra`, system: S, parent: 'thoracic_vc' })),
  ...ORD.slice(0, 5).map((o, i) => ({ key: `l${i + 1}`, en: `${o} lumbar vertebra`, system: S, parent: 'lumbar_vc' })),
  { key: 'sacrum', en: 'sacrum', system: S, parent: 'vertebral_column' },
  { key: 'coccyx', en: 'coccyx', wd: 'coccyx', system: S, parent: 'vertebral_column' },

  { key: 'rib_cage', en: 'rib cage', system: S, parent: 'skeletal_system', group: true },
  { key: 'manubrium', en: 'manubrium', system: S, parent: 'rib_cage' },
  { key: 'sternum_body', en: 'body of sternum', system: S, parent: 'rib_cage' },
  { key: 'xiphoid', en: 'xiphoid process', system: S, parent: 'rib_cage' },
  { key: 'rib', en: 'rib', system: S, parent: 'rib_cage', group: true },
  ...ORD.map((o, i) => ({ key: `rib${i + 1}`, en: `${o} rib`, system: S, parent: 'rib', sided: true })),

  { key: 'clavicle', en: 'clavicle', system: S, parent: 'skeletal_system', sided: true },
  { key: 'scapula', en: 'scapula', system: S, parent: 'skeletal_system', sided: true },
  { key: 'humerus', en: 'humerus', system: S, parent: 'skeletal_system', sided: true },
  { key: 'radius', en: 'radius', system: S, parent: 'skeletal_system', sided: true },
  { key: 'ulna', en: 'ulna', system: S, parent: 'skeletal_system', sided: true },
  { key: 'carpal', en: 'carpal bone', system: S, parent: 'skeletal_system', sided: true },
  { key: 'metacarpal', en: 'metacarpal bone', system: S, parent: 'skeletal_system', group: true },
  ...ORD.slice(0, 5).map((o, i) => ({ key: `mc${i + 1}`, en: `${o} metacarpal bone`, system: S, parent: 'metacarpal', sided: true })),
  { key: 'finger_phalanx', en: 'phalanx of finger', system: S, parent: 'skeletal_system', group: true },
  ...['thumb', 'index finger', 'middle finger', 'ring finger', 'little finger'].map((f, i) => ({
    key: `fp${i + 1}`,
    en: `phalanx of ${f}`,
    system: S,
    parent: 'finger_phalanx',
    sided: true,
  })),

  { key: 'bony_pelvis', en: 'bony pelvis', system: S, parent: 'skeletal_system', group: true },
  { key: 'hip_bone', en: 'hip bone', system: S, parent: 'bony_pelvis', sided: true },
  { key: 'femur', en: 'femur', system: S, parent: 'skeletal_system', sided: true },
  { key: 'patella', en: 'patella', system: S, parent: 'skeletal_system', sided: true },
  { key: 'tibia', en: 'tibia', system: S, parent: 'skeletal_system', sided: true },
  { key: 'fibula', en: 'fibula', system: S, parent: 'skeletal_system', sided: true },
  { key: 'talus', en: 'talus', system: S, parent: 'skeletal_system', sided: true },
  { key: 'calcaneus', en: 'calcaneus', system: S, parent: 'skeletal_system', sided: true },
  { key: 'tarsal', en: 'tarsal bone', system: S, parent: 'skeletal_system', sided: true },
  { key: 'metatarsal', en: 'metatarsal bone', system: S, parent: 'skeletal_system', group: true },
  ...ORD.slice(0, 5).map((o, i) => ({ key: `mt${i + 1}`, en: `${o} metatarsal bone`, system: S, parent: 'metatarsal', sided: true })),
  { key: 'toe_phalanx', en: 'phalanx of toe', system: S, parent: 'skeletal_system', group: true },
  ...['big toe', 'second toe', 'third toe', 'fourth toe', 'little toe'].map((f, i) => ({
    key: `tp${i + 1}`,
    en: `phalanx of ${f}`,
    system: S,
    parent: 'toe_phalanx',
    sided: true,
  })),

  // ── Muscles ───────────────────────────────────────────────────────────────
  { key: 'muscle_organ', en: 'muscle organ', system: M, parent: null, group: true },
  { key: 'temporalis', en: 'temporalis', wd: 'temporal muscle', system: M, parent: 'muscle_organ', sided: true },
  { key: 'masseter', en: 'masseter', wd: 'masseter muscle', system: M, parent: 'muscle_organ', sided: true },
  { key: 'scm', en: 'sternocleidomastoid', system: M, parent: 'muscle_organ', sided: true },
  { key: 'trapezius', en: 'trapezius', wd: 'trapezius muscle', system: M, parent: 'muscle_organ', sided: true },
  { key: 'deltoid', en: 'deltoid', wd: 'deltoid muscle', system: M, parent: 'muscle_organ', sided: true },
  { key: 'pec_major', en: 'pectoralis major', wd: 'pectoralis major', system: M, parent: 'muscle_organ', sided: true },
  { key: 'serratus', en: 'serratus anterior', system: M, parent: 'muscle_organ', sided: true },
  { key: 'lat_dorsi', en: 'latissimus dorsi', wd: 'latissimus dorsi muscle', system: M, parent: 'muscle_organ', sided: true },
  { key: 'biceps', en: 'biceps brachii', wd: 'human musculus biceps brachii', system: M, parent: 'muscle_organ', sided: true },
  { key: 'triceps', en: 'triceps brachii', wd: 'triceps brachii muscle', system: M, parent: 'muscle_organ', sided: true },
  { key: 'brachioradialis', en: 'brachioradialis', system: M, parent: 'muscle_organ', sided: true },
  { key: 'rectus_abd', en: 'rectus abdominis', wd: 'rectus abdominis muscle', system: M, parent: 'muscle_organ', sided: true },
  { key: 'ext_oblique', en: 'external oblique', system: M, parent: 'muscle_organ', sided: true },
  { key: 'glut_max', en: 'gluteus maximus', system: M, parent: 'muscle_organ', sided: true },
  { key: 'sartorius', en: 'sartorius', system: M, parent: 'muscle_organ', sided: true },
  { key: 'rectus_fem', en: 'rectus femoris', system: M, parent: 'muscle_organ', sided: true },
  { key: 'vastus_lat', en: 'vastus lateralis', system: M, parent: 'muscle_organ', sided: true },
  { key: 'vastus_med', en: 'vastus medialis', system: M, parent: 'muscle_organ', sided: true },
  { key: 'adductor_longus', en: 'adductor longus', system: M, parent: 'muscle_organ', sided: true },
  { key: 'biceps_fem', en: 'biceps femoris', wd: 'biceps femoris muscle', system: M, parent: 'muscle_organ', sided: true },
  { key: 'tibialis_ant', en: 'tibialis anterior', system: M, parent: 'muscle_organ', sided: true },
  { key: 'gastrocnemius', en: 'gastrocnemius', wd: 'gastrocnemius muscle', system: M, parent: 'muscle_organ', sided: true },
  { key: 'soleus', en: 'soleus', system: M, parent: 'muscle_organ', sided: true },
  { key: 'diaphragm', en: 'diaphragm', system: M, parent: 'muscle_organ' },

  // ── Heart and great vessels ───────────────────────────────────────────────
  { key: 'cardiovascular_system', en: 'cardiovascular system', system: C, parent: null, group: true },
  { key: 'heart', en: 'heart', system: C, parent: 'cardiovascular_system', group: true },
  { key: 'right_atrium', en: 'right atrium', system: C, parent: 'heart' },
  { key: 'right_ventricle', en: 'right ventricle', system: C, parent: 'heart' },
  { key: 'left_atrium', en: 'left atrium', system: C, parent: 'heart' },
  { key: 'left_ventricle', en: 'left ventricle', system: C, parent: 'heart' },
  { key: 'aorta', en: 'aorta', system: C, parent: 'cardiovascular_system', group: true },
  { key: 'asc_aorta', en: 'ascending aorta', system: C, parent: 'aorta' },
  { key: 'aortic_arch', en: 'arch of aorta', system: C, parent: 'aorta' },
  { key: 'desc_thoracic_aorta', en: 'descending thoracic aorta', system: C, parent: 'aorta' },
  { key: 'abd_aorta', en: 'abdominal aorta', system: C, parent: 'aorta' },
  { key: 'brachiocephalic_artery', en: 'brachiocephalic artery', system: C, parent: 'cardiovascular_system' },
  { key: 'common_carotid', en: 'common carotid artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'subclavian_artery', en: 'subclavian artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'axillary_artery', en: 'axillary artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'brachial_artery', en: 'brachial artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'radial_artery', en: 'radial artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'ulnar_artery', en: 'ulnar artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'renal_artery', en: 'renal artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'common_iliac_artery', en: 'common iliac artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'external_iliac_artery', en: 'external iliac artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'femoral_artery', en: 'femoral artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'popliteal_artery', en: 'popliteal artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'anterior_tibial_artery', en: 'anterior tibial artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'posterior_tibial_artery', en: 'posterior tibial artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'pulmonary_trunk', en: 'pulmonary trunk', system: C, parent: 'cardiovascular_system' },
  { key: 'pulmonary_artery', en: 'pulmonary artery', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'svc', en: 'superior vena cava', system: C, parent: 'cardiovascular_system' },
  { key: 'ivc', en: 'inferior vena cava', system: C, parent: 'cardiovascular_system' },
  { key: 'brachiocephalic_vein', en: 'brachiocephalic vein', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'internal_jugular', en: 'internal jugular vein', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'subclavian_vein', en: 'subclavian vein', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'renal_vein', en: 'renal vein', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'common_iliac_vein', en: 'common iliac vein', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'femoral_vein', en: 'femoral vein', system: C, parent: 'cardiovascular_system', sided: true },
  { key: 'great_saphenous', en: 'great saphenous vein', system: C, parent: 'cardiovascular_system', sided: true },

  // ── Respiratory ───────────────────────────────────────────────────────────
  { key: 'respiratory_system', en: 'respiratory system', system: R, parent: null, group: true },
  { key: 'larynx', en: 'larynx', wd: 'larynx', system: R, parent: 'respiratory_system' },
  { key: 'trachea', en: 'trachea', system: R, parent: 'respiratory_system' },
  { key: 'main_bronchus', en: 'main bronchus', system: R, parent: 'respiratory_system', sided: true },
  { key: 'lung', en: 'lung', wd: 'human lung', system: R, parent: 'respiratory_system', sided: true },

  // ── Digestive ─────────────────────────────────────────────────────────────
  { key: 'alimentary_system', en: 'alimentary system', system: D, parent: null, group: true },
  { key: 'tongue', en: 'tongue', system: D, parent: 'alimentary_system' },
  { key: 'esophagus', en: 'esophagus', system: D, parent: 'alimentary_system' },
  { key: 'stomach', en: 'stomach', system: D, parent: 'alimentary_system' },
  { key: 'liver', en: 'liver', system: D, parent: 'alimentary_system' },
  { key: 'gallbladder', en: 'gallbladder', system: D, parent: 'alimentary_system' },
  { key: 'pancreas', en: 'pancreas', system: D, parent: 'alimentary_system' },
  { key: 'small_intestine', en: 'small intestine', system: D, parent: 'alimentary_system', group: true },
  { key: 'duodenum', en: 'duodenum', system: D, parent: 'small_intestine' },
  { key: 'jejunum', en: 'jejunum', system: D, parent: 'small_intestine' },
  { key: 'ileum', en: 'ileum', system: D, parent: 'small_intestine' },
  { key: 'large_intestine', en: 'large intestine', system: D, parent: 'alimentary_system', group: true },
  { key: 'cecum', en: 'cecum', system: D, parent: 'large_intestine' },
  { key: 'appendix', en: 'appendix', system: D, parent: 'large_intestine' },
  { key: 'asc_colon', en: 'ascending colon', system: D, parent: 'large_intestine' },
  { key: 'trans_colon', en: 'transverse colon', system: D, parent: 'large_intestine' },
  { key: 'desc_colon', en: 'descending colon', system: D, parent: 'large_intestine' },
  { key: 'sigmoid_colon', en: 'sigmoid colon', wd: 'sigmoid colon', system: D, parent: 'large_intestine' },
  { key: 'rectum', en: 'rectum', system: D, parent: 'large_intestine' },

  // ── Urinary ───────────────────────────────────────────────────────────────
  { key: 'urinary_system', en: 'urinary system', system: U, parent: null, group: true },
  { key: 'kidney', en: 'kidney', system: U, parent: 'urinary_system', sided: true },
  { key: 'ureter', en: 'ureter', system: U, parent: 'urinary_system', sided: true },
  { key: 'bladder', en: 'urinary bladder', system: U, parent: 'urinary_system' },

  // ── Nervous ───────────────────────────────────────────────────────────────
  { key: 'nervous_system', en: 'nervous system', system: N, parent: null, group: true },
  { key: 'brain', en: 'brain', system: N, parent: 'nervous_system', group: true },
  { key: 'cerebral_hemisphere', en: 'cerebral hemisphere', wd: 'cerebral hemisphere', system: N, parent: 'brain', sided: true },
  { key: 'cerebellum', en: 'cerebellum', system: N, parent: 'brain' },
  { key: 'brainstem', en: 'brainstem', system: N, parent: 'brain' },
  { key: 'spinal_cord', en: 'spinal cord', system: N, parent: 'nervous_system' },
  { key: 'sciatic_nerve', en: 'sciatic nerve', wd: 'sciatic nerve', system: N, parent: 'nervous_system', sided: true },

  // ── Skin (one concept in the source, so one mesh wrapping the body) ──────────
  { key: 'skin', en: 'skin', system: K, parent: null },
];

export default entries;
