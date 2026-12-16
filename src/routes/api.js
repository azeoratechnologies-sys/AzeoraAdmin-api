const express = require('express');
const router = express.Router();

const dashboardController = require('../controllers/dashboardController');
const subscriptionController = require('../controllers/subscriptionController');
const leadController = require('../controllers/leadController');
const authController = require('../controllers/authController');
const countryController = require('../controllers/countryController');

const userController = require('../controllers/userController');

router.post('/auth/login', authController.login);

// User Management (Admin only)
router.get('/users', userController.getUsers);
router.post('/users', userController.createUser);
router.patch('/users/:id', userController.updateUser);
router.delete('/users/:id', userController.deleteUser);
router.get('/permissions', userController.getAllPermissions);


// Countries
router.get('/countries', countryController.getCountries);
router.post('/countries', countryController.createCountry);
const planController = require('../controllers/planController');
const couponController = require('../controllers/couponController');

/**
 * @swagger
 * /dashboard/kpis:
 *   get:
 *     summary: Get dashboard KPI metrics
 *     tags: [Dashboard]
 *     responses:
 *       200:
 *         description: Dashboard metrics
 */
router.get('/dashboard/kpis', dashboardController.getKPIs);

/**
 * @swagger
 * /dashboard/charts:
 *   get:
 *     summary: Get dashboard chart data
 *     tags: [Dashboard]
 *     responses:
 *       200:
 *         description: Chart data for revenue and subscriptions
 */
router.get('/dashboard/charts', dashboardController.getCharts);

// Subscriptions
/**
 * @swagger
 * /subscriptions:
 *   get:
 *     summary: Get all subscriptions
 *     tags: [Subscriptions]
 *     responses:
 *       200:
 *         description: List of subscriptions
 */
router.get('/subscriptions', subscriptionController.getAllSubscriptions);

/**
 * @swagger
 * /subscriptions:
 *   post:
 *     summary: Create a new subscription
 *     tags: [Subscriptions]
 *     responses:
 *       201:
 *         description: Subscription created
 */
router.post('/subscriptions', subscriptionController.createSubscription);
router.patch('/subscriptions/:id', subscriptionController.updateSubscription);

/**
 * @swagger
 * /subscriptions/renew:
 *   post:
 *     summary: Renew an existing subscription
 *     tags: [Subscriptions]
 *     responses:
 *       200:
 *         description: Subscription renewed
 */
router.post('/subscriptions/renew', subscriptionController.renewSubscription);
router.delete('/subscriptions/:id', subscriptionController.deleteSubscription);

router.get('/subscriptions/alerts', subscriptionController.getExpiryAlerts);

// Leads / CRM
/**
 * @swagger
 * /leads:
 *   get:
 *     summary: Get all leads
 *     tags: [Leads]
 *     responses:
 *       200:
 *         description: List of leads
 */
router.get('/leads', leadController.getLeads);

/**
 * @swagger
 * /leads:
 *   post:
 *     summary: Create a new lead
 *     tags: [Leads]
 *     responses:
 *       201:
 *         description: Lead created
 */
router.post('/leads', leadController.createLead);

/**
 * @swagger
 * /leads/{id}:
 *   patch:
 *     summary: Update a lead
 *     tags: [Leads]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lead updated
 */
router.patch('/leads/:id', leadController.updateLead);

/**
 * @swagger
 * /leads/{id}/convert:
 *   post:
 *     summary: Convert lead to subscription
 *     tags: [Leads]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lead converted
 */
router.post('/leads/:id/convert', leadController.convertLead);

router.delete('/leads/:id', leadController.deleteLead);

// Plans
/**
 * @swagger
 * /plans:
 *   get:
 *     summary: Get all subscription plans
 *     tags: [Plans]
 *     responses:
 *       200:
 *         description: List of plans
 */
router.get('/plans', planController.getPlans);

/**
 * @swagger
 * /plans:
 *   post:
 *     summary: Create a new plan
 *     tags: [Plans]
 *     responses:
 *       201:
 *         description: Plan created
 */
router.post('/plans', planController.createPlan);

/**
 * @swagger
 * /plans/{id}:
 *   patch:
 *     summary: Update a plan
 *     tags: [Plans]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Plan updated
 */
router.patch('/plans/:id', planController.updatePlan);

/**
 * @swagger
 * /plans/{id}:
 *   delete:
 *     summary: Delete a plan
 *     tags: [Plans]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Plan deleted
 */
router.delete('/plans/:id', planController.deletePlan);

// Coupons
/**
 * @swagger
 * /coupons:
 *   get:
 *     summary: Get all coupons
 *     tags: [Coupons]
 *     responses:
 *       200:
 *         description: List of coupons
 */
router.get('/coupons', couponController.getCoupons);

/**
 * @swagger
 * /coupons:
 *   post:
 *     summary: Create a new coupon
 *     tags: [Coupons]
 *     responses:
 *       201:
 *         description: Coupon created
 */
router.post('/coupons', couponController.createCoupon);

/**
 * @swagger
 * /coupons/{id}:
 *   patch:
 *     summary: Update a coupon
 *     tags: [Coupons]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Coupon updated
 */
router.patch('/coupons/:id', couponController.updateCoupon);

/**
 * @swagger
 * /coupons/{id}:
 *   delete:
 *     summary: Delete a coupon
 *     tags: [Coupons]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Coupon deleted
 */
router.delete('/coupons/:id', couponController.deleteCoupon);

// Notifications
const notificationController = require('../controllers/notificationController');
router.get('/notifications', notificationController.getNotifications);
router.get('/notifications/unread-count', notificationController.getUnreadCount);
router.patch('/notifications/:id/read', notificationController.markAsRead);
router.post('/notifications/read-all', notificationController.markAllAsRead);

// Payments & Gateway Config
const paymentController = require('../controllers/paymentController');
router.get('/payments/config', paymentController.getPaymentConfig);
router.post('/payments/config', paymentController.savePaymentConfig);
router.post('/payments/phonepe/initiate', paymentController.initiatePhonePePayment);
router.get('/payments/phonepe/status/:transactionId', paymentController.verifyPhonePeStatus);

// System Config / Support Configuration
const configController = require('../controllers/configController');
router.get('/config/support', configController.getSupportConfig);
router.post('/config/support', configController.saveSupportConfig);

// App Versions Configuration
const appVersionController = require('../controllers/appVersionController');
router.get('/config/versions', appVersionController.getAppVersions);
router.get('/config/versions/:platform', appVersionController.getAppVersionByPlatform);
router.post('/config/versions', appVersionController.saveAppVersion);

// Suggestions
const suggestionController = require('../controllers/suggestionController');
router.get('/suggestions', suggestionController.getAllSuggestions);
router.post('/suggestions/:id/reply', suggestionController.replyToSuggestion);

// Clients Usage
const clientController = require('../controllers/clientController');
router.post('/clients/:id/last-usage', clientController.updateLastUsage);
router.get('/admin/clients-usage', clientController.getAllClientsUsage);

// TAVRO Product Entity (Digital Business Card)
const tavroController = require('../controllers/tavroController');
router.get('/tavro/plans', tavroController.getPlans);
router.post('/tavro/plans', tavroController.createPlan);
router.patch('/tavro/plans/:id', tavroController.updatePlan);
router.delete('/tavro/plans/:id', tavroController.deletePlan);
router.get('/tavro/subscriptions', tavroController.getSubscriptions);
router.post('/tavro/register', tavroController.registerOrUpdateCustomer);
router.get('/tavro/subscription-status', tavroController.getSubscriptionStatus);
router.get('/tavro/dashboard', tavroController.getDashboard);
router.get('/tavro/payment-config', tavroController.getPaymentConfig);
router.post('/tavro/payment-success', tavroController.confirmRazorpayPayment);

module.exports = router;
