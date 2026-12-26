const router = require('express').Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const u = require('../controllers/userController');
const p = require('../controllers/postController');

router.use(['/users', '/posts', '/comments'], auth);

router.get('/users', u.list);
router.put('/users/profile', upload.single('avatar'), u.update);
router.get('/users/:id', u.get);
router.get('/users/:id/posts', u.posts);
router.post('/users/:id/follow', u.toggleFollow);
router.get('/users/:id/followers', u.followers);
router.get('/users/:id/following', u.following);

router.route('/posts').get(p.list).post(upload.single('image'), p.create);
router.route('/posts/:id').get(p.get).put(p.update).delete(p.remove);
router.post('/posts/:id/like', p.toggleLike);
router.route('/posts/:id/comments').get(p.comments).post(p.addComment);
router.delete('/comments/:id', p.removeComment);

module.exports = router;
