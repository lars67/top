'use strict';

var express = require('express');
var expressJwt = require('express-jwt');
var jwt = require('jsonwebtoken');
var bodyParser = require('body-parser');

const port = 5033;
const appUrls = ['http://5.9.55.75:5555/top', 'http://localhost:5555/top', 'http://top:8088'];
const secret = 'TOP1234567890-S3cr3t';

var users = require('./users.json');

var app = express();
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(function (req, res, next) {
  if (req.headers && req.headers.origin  && req.headers.origin) {
    appUrls.forEach(function (url) {
      if (url.ndexOf(appUrl) > -1) {
        res.header('Access-Control-Allow-Origin', req.headers.origin);
        res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE");
        res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
      }
    });
  }
  next();
});

app.get('/' , function (req, res) {
  res.send('TOP Auth Server');
});

app.post('/logined' , function (req, res) {
  var q = jwt.decode(req.body.token, secret);
  if (q && q.user && q.password) {
    var token = jwt.sign({user:q.user, password:q.password}, secret, {expiresIn: '3d'});
    res.json({
      result: 'ok',
      user : q.user,
      token: token
    });
  } else {
    res.status(401).body('User or password not valid');
  }
});

app.post('/authenticate', function (req, res) {
  var username = req.body.u;
  var password = req.body.p;
  if ( users[username] &&  users[username]  ===  password){
    // generate the jwt token with our user info
    var token = jwt.sign({user:username, password:password}, secret, {expiresIn: '3d'});
    res.json({
      result: 'ok',
      token: token
    });
  } else {
    res.status(401).body('User or password not valid');
  }


});



app.listen(port, function() {
  console.log('Express server listening on port '+ port);
});



