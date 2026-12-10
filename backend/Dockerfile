FROM mcr.microsoft.com/dotnet/sdk:10.0-alpine AS build
WORKDIR /src
COPY Directory.Build.props Directory.Packages.props Clinica.slnx ./
COPY Platform/Clinica.Platform.csproj Platform/
COPY Hosts/Monolith/Clinica.csproj Hosts/Monolith/
RUN dotnet restore Hosts/Monolith/Clinica.csproj
COPY . .
RUN dotnet publish Hosts/Monolith/Clinica.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine AS runtime
RUN apk add --no-cache icu-libs icu-data-full tzdata
ENV DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=false \
    ASPNETCORE_HTTP_PORTS=8080
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Clinica.dll"]
