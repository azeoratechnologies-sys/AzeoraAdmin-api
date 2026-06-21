const supabase = require('../config/supabase');

/**
 * @swagger
 * /api/config/versions:
 *   get:
 *     summary: Retrieve all app version configurations
 *     tags: [App Version]
 *     responses:
 *       200:
 *         description: A list of app version configurations
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                   platform:
 *                     type: string
 *                   latest_version:
 *                     type: string
 *                   last_version:
 *                     type: string
 *                   is_mandatory:
 *                     type: boolean
 *                   download_url:
 *                     type: string
 *                   release_notes:
 *                     type: string
 *                   created_at:
 *                     type: string
 *                   updated_at:
 *                     type: string
 */
async function getAppVersions(req, res) {
  try {
    const { data, error } = await supabase
      .from('app_versions')
      .select('*')
      .order('platform', { ascending: true });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error('Error fetching app versions:', error.message);
    res.status(500).json({ error: error.message });
  }
}

/**
 * @swagger
 * /api/config/versions/{platform}:
 *   get:
 *     summary: Retrieve app version configuration for a platform
 *     tags: [App Version]
 *     parameters:
 *       - in: path
 *         name: platform
 *         required: true
 *         schema:
 *           type: string
 *         description: Platform name (android or ios)
 *     responses:
 *       200:
 *         description: The version configuration details
 *       404:
 *         description: Config not found
 */
async function getAppVersionByPlatform(req, res) {
  try {
    const { platform } = req.params;
    const { data, error } = await supabase
      .from('app_versions')
      .select('*')
      .eq('platform', platform.toLowerCase())
      .single();

    if (error) {
      return res.status(404).json({ error: `Version config for platform '${platform}' not found` });
    }
    res.json(data);
  } catch (error) {
    console.error('Error fetching app version by platform:', error.message);
    res.status(500).json({ error: error.message });
  }
}

/**
 * @swagger
 * /api/config/versions:
 *   post:
 *     summary: Save or update app version configuration
 *     tags: [App Version]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - platform
 *               - latestVersion
 *               - lastVersion
 *             properties:
 *               platform:
 *                 type: string
 *                 example: android
 *               latestVersion:
 *                 type: string
 *                 example: 1.1.0
 *               lastVersion:
 *                 type: string
 *                 example: 1.0.0
 *               isMandatory:
 *                 type: boolean
 *                 example: false
 *               downloadUrl:
 *                 type: string
 *                 example: https://play.google.com/store/apps/details?id=com.fitsuite.fitops
 *               releaseNotes:
 *                 type: string
 *                 example: "- New tailor management\n- Bug fixes"
 *     responses:
 *       200:
 *         description: Configuration saved successfully
 */
async function saveAppVersion(req, res) {
  try {
    const { platform, latestVersion, lastVersion, isMandatory, downloadUrl, releaseNotes } = req.body;

    if (!platform || !latestVersion || !lastVersion) {
      return res.status(400).json({ error: 'platform, latestVersion, and lastVersion are required' });
    }

    const payload = {
      platform: platform.toLowerCase(),
      latest_version: latestVersion,
      last_version: lastVersion,
      is_mandatory: !!isMandatory,
      download_url: downloadUrl || '',
      release_notes: releaseNotes || '',
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('app_versions')
      .upsert(payload, { onConflict: 'platform' })
      .select();

    if (error) throw error;
    res.json({ success: true, message: 'App version configuration saved successfully', data: data[0] });
  } catch (error) {
    console.error('Error saving app version:', error.message);
    res.status(500).json({ error: error.message });
  }
}

module.exports = {
  getAppVersions,
  getAppVersionByPlatform,
  saveAppVersion
};
