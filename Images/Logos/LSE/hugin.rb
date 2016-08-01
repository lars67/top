require 'date'
require 'net/http'

def get_historical_data(symbol, startDateString, endDateString)
	startDate = Date.parse(startDateString)
	endDate = Date.parse(endDateString)
	query = "/table.csv?s=#{symbol}&g=d" +
	        "&a=#{startDate.month-1}&b=#{startDate.mday}&c=#{startDate.year}" + 
	        "&d=#{endDate.month-1}&e=#{endDate.mday}&f=#{endDate.year.to_s}"
	Net::HTTP.start("itable.finance.yahoo.com", 80) { |http|
		res = http.get(query)
		File.open("#{symbol}.csv", 'w') do |fout|
			fout.puts res.body
		end
	}
end

def get_logos(host, url, file_name)
	ret = false
	Net::HTTP.start(host, 80) { |http|
		res = http.get(url)
		if res.is_a?(Net::HTTPOK) && res.body[0..2] == "GIF"
			File.open(file_name, 'wb') do |fout|
				fout.write res.body
			end
			ret = true
		end
	}
	ret
end

def run_nasdaq(download_logo, download_historic, file_name)
	success_no = 0
	error_no = 0
	skipped_no = 0
	File.open(file_name, 'r') do |f|
		while line = f.gets
			fields = line.split('|')
			symbol = fields[0].chomp
			name_type = fields[1].split(" - ")
			type = name_type[1].chomp.upcase if (name_type.length == 2)
			if symbol != 'Symbol'
				if download_historic
					get_historical_data(symbol, '2007-01-01', Date.today.to_s)
				elsif download_logo
					if type == "COMMON STOCK"
						image_file_name = "#{symbol}.gif"
						if get_logos("content.nasdaq.com", "/logos/#{image_file_name}", image_file_name)
							print "#{symbol} - OK\n"
							success_no += 1
						else
							print "#{symbol} - ERROR\n"
							error_no += 1
						end
					else
						puts "#{symbol} - SKIPPED (not common stock)"
						skipped_no += 1
					end
				end
			end
		end
		{:success_no => success_no, :error_no => error_no, :skipped_no => skipped_no}
	end
end

def run_amex(download_logo, download_historic, file_name)
	success_no = 0
	error_no = 0
	skipped_no = 0
	File.open(file_name, 'r') do |f|
		while line = f.gets
			fields = line.split("\",\"")
			if fields.length == 2
				symbol = fields[1].chomp
				if symbol != 'Symbol'
					# Trim quotation marks
					symbol.slice!("\"")
					if download_historic
						get_historical_data(symbol, '2007-01-01', Date.today.to_s)
					elsif download_logo
						image_file_name = "#{symbol}.gif"
						if get_logos("www.amex.com", "/images/Logo_#{image_file_name}", image_file_name)
							print "#{symbol} - OK\n"
							success_no += 1
						else
							print "#{symbol} - ERROR\n"
							error_no += 1
						end
					end
				end
			end
		end
		{:success_no => success_no, :error_no => error_no, :skipped_no => skipped_no}
	end
end

def run_nordic(download_logo, download_historic, file_name)
	success_no = 0
	error_no = 0
	skipped_no = 0
	File.open(file_name, 'r') do |f|
		while line = f.gets
			fields = line.split(";")
			symbol = fields[0].chomp
			if download_historic
				get_historical_data(symbol, '2007-01-01', Date.today.to_s)
			elsif download_logo
				root = symbol.split(" ")[0]
				image_file_name = "#{root}.gif"
				if get_logos("www.huginonline.co.uk", "/#{root}/logo.gif", image_file_name)
					print "#{root} - OK\n"
					success_no += 1
				else
					print "#{root} - ERROR\n"
					error_no += 1
				end
			end
		end
		{:success_no => success_no, :error_no => error_no, :skipped_no => skipped_no}
	end
end

def run()
	print ("Select exchange (A - Amex, N - NASDAQ, O - Nordic): ")
	exchange = STDIN.gets.chomp!

	print("File name with symbols: ")
	file_name = STDIN.gets.chomp!

	print("Download logos (y/n): ")
	logos = STDIN.gets.chomp!
	if logos == 'y' || logos == 'Y'
		download_logos = true
	end

	print("Download historical data (y/n): ")
	historical = STDIN.gets.chomp!
	if historical == 'y' || historical == 'Y'
		download_historical = true
	end
	
	if exchange == 'a' || exchange == 'A'
		success = run_amex(download_logos, download_historical, file_name)
	elsif exchange == 'n' || exchange == 'N'
		success = run_nasdaq(download_logos, download_historical, file_name)
	elsif exchange == 'o' || exchange == 'O'
		success = run_nordic(download_logos, download_historical, file_name)
	else
		puts("Unknown exchange.")
	end
	
	if success
		success_no = success[:success_no]
		error_no = success[:error_no]
		skipped_no = success[:skipped_no]
		puts "***********************"
		puts "Success: #{success_no}"
		puts "Errors: #{error_no}"
		puts "Skipped: #{skipped_no}"
		puts "***********************"
	end
end

run()