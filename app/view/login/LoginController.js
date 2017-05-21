Ext.define('top.view.login.LoginController', {
	extend: 'Ext.app.ViewController',
	alias: 'controller.login-login',
	requires: [
		'Ext.util.Cookies'
	],
	loginText: 'Logging in...',

	constructor: function () {
		this.callParent(arguments);
	},

	onLaunch: function(){

	},

	clearErrorText: function() {
		this.lookupReference('error').setValue('');
	},

	shakeForm : function(err) {
		var w = this.view.down('form'),
				x0= w.getX(), offset = 30, offset2 = 15, d = 80;
		this.lookupReference('error').setVisible(true);
		this.lookupReference('error').setValue('<span style="color:#FF0000">' + err + '</span>');
			  w.animate( { to: {x:x0-offset}, duration:d } )
				 .animate( { to: {x:x0+offset}, duration:d } )
				 .animate( { to: {x:x0-offset}, duration:d } )
				 .animate( { to: {x:x0+offset2}, duration:d } )
				 .animate( { to: {x:x0-offset2}, duration:d } )
				 .animate( { to: {x:x0}, duration:d})
	},

	hideForm : function() {
		var w = this.view.down('form');
		w.animate( { to: {opaque:0}, duration:500 } )
	},

	onLoginClick: function() {
		this.doLogin();
	},

	doLogin: function() {
		var form = this.lookupReference('login-form'),
			me = this;

		if (form.isValid()) {
			var loginForm = this.lookupReference('login'),
					login = loginForm.getValue(),
				pwd = this.lookupReference('password').getValue();
			loginForm.mask(this.loginText);
			top.app.getController("MainController").loginService.login(login, pwd)
				.then(
				function (rez) {
					loginForm.unmask();
					if (rez.result) {
						window.user_login = login;
						window.user_name = window.user_login;//$(ui[0]).attr("UserDescription")
                        window.user_pwd = pwd;
						window.user_country = rez.country;
						Ext.util.Cookies.set("user_login", login);
						 localStorage.setItem('user-token', rez.token);
						me.hideForm();
                        CONTROLLER.openDB();
                        //Ext.defer(function() {
						//	me.fireEvent('login', login);
						//}, 500);
					} else {
						me.shakeForm( cmd.attr('msg'));
					}
				},
				function(){
					loginForm.unmask();
					me.shakeForm('Login or password incorrect');
				});
		} else {
			//Ext.Msg.alert('Warning', 'Unable to login. \n');
			loginForm.unmask();
		}

	},

	onSignInClick: function() {
		this.hideForm()
		CONTROLLER.showView('top.view.login.SignIn');

	}

});
