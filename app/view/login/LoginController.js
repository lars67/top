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

	onLoginClick: function() {
		this.doLogin();
	},

	doLogin: function() {
		var form = this.lookupReference('login-form'),
			me = this;

		if (form.isValid()) {
			Ext.getBody().mask(this.loginText);
			var login = this.lookupReference('login').getValue(),
				pwd = this.lookupReference('password').getValue();

			top.app.getController("MainController").loginService.login(login, pwd)
				.then(
				function (rez) {
					Ext.getBody().unmask();
					if (rez.result) {
						window.user_login = login;
						//window.user_pwd = pwd;
						window.user_name = window.user_login;//$(ui[0]).attr("UserDescription")
						me.fireEvent('login', login);
					///	Ext.util.Cookies.set("user_name", window.user_name);
						Ext.util.Cookies.set("user_login", login);
					//	Ext.util.Cookies.set("user_pwd", pwd);
						 localStorage.setItem('user-token', rez.token);

					} else {
						Ext.Msg.alert('Warning', cmd.attr('msg'));
					}
				},
				function(){
					Ext.Msg.alert('Warning', 'Login or password incorrect');
					Ext.getBody().unmask();
				});
		} else {
			Ext.Msg.alert('Warning', 'Unable to login. \n');
			Ext.getBody().unmask();
		}



	}

});
