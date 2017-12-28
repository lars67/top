'use strict';

const express = require('express');
const expressJwt = require('express-jwt');
const fs = require('fs')
const https = require('https');
const jwt = require('jsonwebtoken');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const uid = require('uid');
const low = require('lowdb');
const config = require('./config.json');
const mssql = require('./mssql.js').mssql;
const top = require('./topHelper.js').topHelper;
const topHelper = new top();
//const google = require('./googleHelper.js').googleHelper;
//const googleHelper = new google();
const yahoo = require('./yahooHelper.js')
const yahooHelper = new yahoo.yahooHelper();
const emailConfig = config.email;
const db = low('db.json');
db.defaults({signin: [], users: []}).value();

const dbComs = low('dbComs.json');
dbComs.defaults({commands: []}).value();


const port = config.port;
const portSSL = config.portSSL;

const appUrls = config.allowedUrls;
const secret = 'TOP1234567890-S3cr3t';

const app = express();
app.set('view engine', 'ejs');
const now = Date.now();
const max_time_save = 3 * 24 * 3600000;
const actualSign = db.get('signin')
    .cloneDeep()
    .value().filter((s) => {
        s.date && now - s.date < max_time_save;
    });
db.set('signin', actualSign).value();
let yahooQuoteSubscriber;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({extended: true}));
app.use(function (req, res, next) {
    if (req.headers && req.headers.origin && req.headers.origin) {
       // console.log('->' + req.headers.origin);
        appUrls.forEach(function (url) {
            if (req.headers.origin.indexOf(url) > -1) {
               // console.log(url + ' ' + req.headers.origin);
                res.header('Access-Control-Allow-Origin', req.headers.origin);
                res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE");
                res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
            }
        });
    }
    next();
});

app.use(function (err, req, res, next) {
    console.error(err.stack)
    res.status(500).send('Something broken!')
})

app.get('/', function (req, res) {
    res.send('TOP Auth Server');
});

app.get('/top/*', function (req, res, next) {
    console.log('Request URL:', req.originalUrl);
    next();
});


app.post('/logined', (req, res) => {
    const q = jwt.decode(req.body.token, secret);
    var trg;
    if (q && q.user && q.password) {
        const token = jwt.sign({user: q.user, password: q.password}, secret, {expiresIn: '3d'});
        trg = {
            result: 'ok',
            user: q.user,
            pwd: q.password,
            token: token
        }

        if (config.useMSSQL) {
            const con = new mssql(config.useMSSQL, () => {
                con.checkUser(q.user, q.password, (rez, country) => {
                    if (rez) {
                        trg.country = country;
                        res.json(trg);
                    } else {
                        res.status(401).send('User or password not valid');
                    }
                })
            });
        } else {
            const users = db.get('users').value();
            const userObj = users.find((u) => u.login === q.user && u.password === q.password);
            if (userObj) {
                trg.country = userObj.country;
                res.json(trg);
            } else {
                res.status(401).send('User or password not valid');
            }
        }
    } else {
        res.status(401).send('User or password not valid');
    }
});

app.post('/authenticate', (req, res) => {
    const username = req.body.u;
    const password = req.body.p;
    const token = jwt.sign({user: username, password: password}, secret, {expiresIn: '3d'});
    console.log(username + ' ' + password + ' ' + config.useMSSQL);
    var trg = {
        result: 'ok',
        user: username,
        token: token
    };
    if (config.useMSSQL) {
        const con = new mssql(config.useMSSQL, () => {
            con.checkUser(username, password, (rez, country) => {
                if (rez) {
                    trg.country = country;
                    res.json(trg);
                } else {
                    res.status(401).send('User or password not valid');
                }
            })
        });
    } else {
        const users = db.get('users').value();
        console.log('users %j', users);
        const userObj = users.find((u) => u.login === username && u.password === password)
        console.log('userObj ' + userObj);
        if (userObj) {
            trg.country = userObj.country,
                res.json(trg);
        } else {
            res.status(401).send('User or password not valid');
        }
    }
});

app.post('/signin', (req, res) => {
    var obj = req.body;

    function doSign() {
        db.get('signin').push(obj).value();
        console.log('/signin %j', obj);
        sendEmail(res, obj, function (rez) {
            res.json(rez);
        });
    }

    try {
        obj.uid = uid(20);
        obj.date = Date.now();
        const userObj = db.get('users')
            .find({login: obj.login})
            .value();
        if (userObj) {
            res.json({error: `User with login '${obj.login}' already exists`});
        } else {
            if (config.useMSSQL) {
                const con = new mssql(config.useMSSQL, () => {
                    con.findUser(obj.login, (rez, data) => {
                        if (rez) {
                            res.json({error: `User with login '${obj.login}' already exists`});
                        } else {
                            doSign();
                        }
                    })
                })

            } else {
                doSign();
            }
        }
    } catch (err) {
        res.json({err: err});
    }
});

app.get('/confirm', (req, res) => {
    const uid = req.query.uid;
    console.log('uid=' + uid);
    const signObj = db.get('signin')
        .find({uid: uid})
        .value();
    if (signObj) {
        console.log('signObj=%j', signObj);
        db.get('signin').remove(signObj).value();
        delete signObj.uid;
        if (config.useMSSQL) {
            const con = new mssql(config.useMSSQL, () => {
                con.addUser(signObj.login, signObj.password, signObj.firstName, signObj.lastName, signObj.country, (rez) => {
                    if (rez) {
                        res.render('confirmation', {
                            title: 'Registration successful!',
                            description: 'Thanks for signing up with TOP!'
                        });
                    }
                })
            })
        } else {
            db.get('users').push(signObj).value();
            res.render('confirmation', {
                title: 'Registration successful!',
                description: 'Thanks for signing up with TOP!'
            })
        }
    } else {
        res.render('confirmation', {
            title: 'Registration not successful!',
            description: ''
        })
    }
});

app.get('/google/lookup', (req, res) => {
    googleHelper.symbolLookup(req.query.q)
        .then((data) => {
            res.json({result: true, data});
        })
        .catch((err) => {
            res.json({result: false});
        });
});

app.get('/google/historical', (req, res) => {
    googleHelper.historical(req.query.q, req.query.start)// q=exs:symbol, start=Jan+1+2017
        .then((data) => {
           // console.log('html=' + data);
            res.json({result: true, data});
        })
        .catch((err) => {
            res.json({result: false});
        });
});


app.get('/yahoo/lookup', (req, res) => {
    yahooHelper.symbolLookup(req.query.q)
        .then((data) => {
            res.json({result: true, data});
        })
        .catch((err) => {
            res.json({result: false});
        });
});

app.get('/yahoo/historical', (req, res) => {
    yahooHelper.historical(req)// q=exs:symbol, start=Jan+1+2017
        .then((data) => {
           // console.log('html=' + data);
            res.json({result: true, data});
        })
        .catch((err) => {
            res.json({result: false});
        });
});
app.get('/yahoo/intraday', (req, res) => {
    yahooHelper.intraday(req.query.q, req.query.start)
        .then((data) => {
            res.json({result: true, data});
        })
        .catch((err) => {
            res.json({result: false});
        });
});
app.get('/yahoo/test', (req, res) => {
    yahooHelper.test()
        .then((data) => {
            res.end(data);
        })
        .catch((err) => {
            res.json({result: false});
        });
});
app.get('/yahoo/iii', (req, res) => {
    yahooHelper.iii(req.query.q, req.query.start)
        .then((data) => {
            res.json({result: true, data});
        })
        .catch((err) => {
            res.json({result: false});
        });
});

app.get('/yahoo/quotes', (req, res) => {
    yahooHelper.quotes(req.query.q)
        .then((data) => {
            res.json({result: true, data});
        })
        .catch((err) => {
            res.json({result: false});
        });
});
app.get('/yahoo/quotes2', (req, res) => {
    if (!yahooQuoteSubscriber) {
        yahooQuoteSubscriber = new yahoo.QuoteSubscriber(yahooHelper);
    }
    yahooQuoteSubscriber.getQuotes(req.query.q)
        .then((data) => {
            res.json({result: true, data});
        })
        .catch((err) => {
            res.json({result: false});
        });
});


app.get('/yahoo/options', (req, res) => {
    yahooHelper.options(req.query.q)
        .then((data) => {
            res.json({result: true, data});
        })
        .catch((err) => {
            res.json({result: false});
        });
});

app.get('/yahoo/longPolling', (req, res) => {
    yahooHelper.longPolling(req.query.q)
        .then((data) => {
            res.json({result: true, data});
        })
        .catch((err) => {
            res.json({result: false});
        });
});

app.get('/echo', (req, res) => {
    debugger;
    res.end('ok');
});

app.get('/top/lookup', (req, res) => {
    console.log('/top/lookup '+req.query.q);
   /* const y = yahooHelper.symbolLookup(req.query.q).catch( ()=> {
           console.log('catch promice');
        }
    );*/
    const i = topHelper.symbolLookup(req.query.q);

    res.json({result: true, data: i.map(function(r) {r.exch="IEX";return r})});
   /* Promise.all([i, y]).then(values => {
        console.log('2 promices');
        res.json({result: true, data: topHelper.mixLookup(values, yahooHelper)});
    }, err => {
        console.log('err promices');
        res.json({result: false});
    })*/
});

app.get('/top/lookup/all', (req, res) => {
    console.log('/top/lookup '+req.query.q);
    const y = yahooHelper.symbolLookup(req.query.q).catch( ()=> {
           console.log('catch promice');
        }
    );
    const i = topHelper.symbolLookup(req.query.q);

   Promise.all([i, y]).then(values => {
        console.log('2 promices');
        res.json({result: true, data: topHelper.mixLookup(values, yahooHelper)});
    }, err => {
        console.log('err promices');
        res.json({result: false});
    })
});

app.get('/top/historical', (req, res) => {
        var r = {q: req.query.q},
            range = req.query.range,
            d = new Date(),
            end = d.toISOString().slice(0, 10),
            interval = '1d';

        switch (range) {
            case '5y':
                d.setFullYear(d.getFullYear() - 5);
                interval = '15d';
                break;
            case '2y':
                d.setFullYear(d.getFullYear() - 2);
                interval = '5d';
                break;
            case '1y':
                d.setFullYear(d.getFullYear() - 1);
                break;
            case 'ytd':
            default:
                d.setMonth(0);
                break;
            case '6m':
                d.setMonth(d.getMonth() - 6);
                break;
            case '3m':
                d.setMonth(d.getMonth() - 3);
                break;
            case '1m':
                d.setMonth(d.getMonth() - 1);
        }
        r.start = d.toISOString().slice(0, 10);
        r.interval = interval;
//    Date,Open,High,Low,Close,Adj Close,Volume
 //   2017-07-21,962.250000,973.229980,960.150024,972.919983,972.919983,1711000

    yahooHelper.historical({query: r})// q=exs:symbol, start=Jan+1+2017
            .then((data) => {

                res.json({
                    result: true,
                    data: data.map(row => {
                        row.splice(5, 1);//skip adj close
                        for (let j = 1; j < row.length; j++) {
                            row[j] = parseFloat(row[j]);
                        }
                        return row;
                    })
                })
            })
            .catch((err) => {
                res.json({result: false});
            });
    }
)

app.post('/commands/save', (req, res) => {
   console.log(req.body);
   dbComs.set('commands', req.body).value();
   const coms = dbComs.get('commands');
   res.json({result: true});
});
app.get('/commands', (req, res) => {
    res.json(dbComs.get('commands')
        .value());
});
app.put('/commands', (req, res) => {
    console.log(req.body);
    const c = dbComs.get('commands')
        .find({value: req.body.value})
        .value();
    console.log('c->'+c);
    if (c) {
        console.log('update');
        dbComs.get('commands')
            .find({value: req.body.value})
            .assign(req.body)
            .value()
    } else {
        dbComs.get('commands')
            .push(req.body)
            .value();
    }
    res.json({result: true});
});

app.delete('/commands', (req, res) => {
    console.log('DELETE '+req.body);
    const comObj = dbComs.get('commands')
        .find({value: req.body.value})
        .value();
    dbComs.get('commands').remove(comObj).value();
    res.json({result: true});
});

///////////////////////////////////
app.listen(port, function () {
    console.log('Express server listening on port ' + port);
});

/*
 https.createServer({
 key: fs.readFileSync('key.pem'),
 cert: fs.readFileSync('cert.pem')
 }, app).listen(portSSL,function() {
 console.log('Express server listening on port '+ portSSL);
 });
 */


function sendEmail(res, user, callback) {
    const transporter = nodemailer.createTransport({
        host: emailConfig.smtp.host,
        port: emailConfig.smtp.port,
        auth: {
            user: emailConfig.from,
            pass: emailConfig.smtp.pwd
        },
        ignoreTLS: true,
        logger: false
    });

// setup e-mail data with unicode symbols
    var fullUrl = `${config.host}/confirm?uid=${user.uid}`;
    res.render('confirm.ejs', {user: user, fullUrl: fullUrl}, (err, html) => {
        if (err) {
            console.log(err);
        } else {
            const mailOptions = {
                from: emailConfig.from,
                to: user.email,
                subject: emailConfig.subject, // Subject line
                html: html,
            };
            transporter.sendMail(mailOptions, function (error, info) {
                const rez = {};
                if (error) {
                    rez.error = error.response;
                }
                callback(rez);
                console.log('Message sent.');
            });
        }
    });


}
/*
 https://github.com/tediousjs/tedious/issues/117


 */
