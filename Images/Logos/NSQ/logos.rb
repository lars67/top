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

def get_logos(symbol)
   file_name = "#{symbol}.gif"
   url = "/logos/#{file_name}"
   ret = false
   Net::HTTP.start("content.nasdaq.com", 80) { |http|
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

download_logo = true
download_historic = nil
success_no = 0
error_no = 0
skipped_no = 0
File.open('symbols.txt', 'r') do |f|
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
               if get_logos(symbol)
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
   puts "***********************"
   puts "Success: #{success_no}"
   puts "Errors: #{error_no}"
   puts "Skipped: #{skipped_no}"
   puts "***********************"
end