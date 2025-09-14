const express = require('express');
const router = express.Router();
const {
    updateProfile,
    getProfile,
    changePassword,
    getAllUsers,
    createUser,
    updateUser,
    deleteUser,
    toggleUserStatus,
    getUserActivity } = require('../controllers/userController');

router.get('/get-profile/:id', getProfile);
router.put('/update-profile/:id', updateProfile);
router.put('/change-password/:id', changePassword);

//Admin
//...
router.get('/admin/all-users', getAllUsers);
router.post('/admin/create-user', createUser);
router.put('/admin/update-user/:id', updateUser);
router.delete('/admin/delete-user/:id', deleteUser);
router.put('/admin/toggle-status/:id', toggleUserStatus);
router.get('/admin/user-activity/:id', getUserActivity);

module.exports = router;


