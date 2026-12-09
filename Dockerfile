FROM php:8.2-apache

# Allow .htaccess rules (protects users.json, data.json, and uploads/)
RUN sed -i '/<Directory \/var\/www\/>/,/<\/Directory>/ s/AllowOverride None/AllowOverride All/' /etc/apache2/apache2.conf

# Raise PHP upload limits for event cover posters (up to 5 MB)
RUN printf "upload_max_filesize = 8M\npost_max_size = 10M\n" > /usr/local/etc/php/conf.d/uploads.ini

WORKDIR /var/www/html
COPY . /var/www/html/

# Ensure Apache (www-data) can write data.json, users.json, and uploads/
RUN mkdir -p /var/www/html/uploads \
    && chown -R www-data:www-data /var/www/html \
    && chmod -R 755 /var/www/html \
    && chmod -R 775 /var/www/html/uploads

EXPOSE 80

# Bind Apache dynamically to Render's $PORT (defaults to 80 locally)
CMD sh -c 'P="${PORT:-80}"; sed -i "s/^Listen .*/Listen $P/" /etc/apache2/ports.conf && sed -i "s/<VirtualHost \*:[0-9]*>/<VirtualHost *:$P>/" /etc/apache2/sites-available/000-default.conf && exec apache2-foreground'
