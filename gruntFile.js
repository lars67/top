module.exports = function(grunt)
{       
	var targetFolder = 'target',
		targetAppJson = targetFolder + '/app.json';

	grunt.loadNpmTasks('grunt-mkdir');
	grunt.loadNpmTasks('grunt-contrib-clean');
	grunt.loadNpmTasks('grunt-contrib-copy');
	grunt.loadNpmTasks('grunt-json-minify');
	grunt.loadNpmTasks('grunt-contrib-cssmin');
	grunt.loadNpmTasks('grunt-run');
	grunt.initConfig
	({
		mkdir: {
			all: {
				options: {
					create: [targetFolder]
				}
			}	
		},
		clean:  {
  			src: [targetFolder+'/**/*']
		},
		copy:   {
			all:  {
				 files: [
					{expand: true, src: ['data/**'], dest: targetFolder},
					{expand: true, src: ['js/**'], dest: targetFolder},
					{expand: true, src: ['Images/**'], dest: targetFolder},
					{expand: true, src: ['sound/**'], dest: targetFolder},
					{expand: true, src: ['auth/**'], dest: targetFolder},
					{expand: true, cwd: 'build/production/top/', src: ['resources/**'], dest: targetFolder},
					{expand: true, cwd: 'build/production/top/', src: ['app.js', 'index.html', 'app.json'], dest: targetFolder},
			       ]
			}, 
	    themes: {
				  files: [
					{expand: true, cwd: 'build/production/top/resources/', src: ['**'], dest: targetFolder +'/resources/'},
					]						
				}   
	        },
		'json-minify': {
			  buildAppJson: {
			    	files: targetAppJson
			  }
		},
 		run: {
			npm : {
					options: {
						cwd : targetFolder + '/auth'
					},
		      cmd: 'npm',
		      args: ['install']
		    }
		 }
	});
	console.log("start");


	grunt.registerTask('auth', 'create Auth server', ['run:npm']);
	grunt.registerTask('dev-copy-themes', 'copy theme to project theme folder', ['copy:themes']);
	grunt.registerTask('default', 'Build the site', ['mkdir', 'clean', 'copy:all', 
		'json-minify:buildAppJson', /*'run:npm'*/]);

};
