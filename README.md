# pianus
Piano tool web page project. Interactive Piano for playing, learning and composing.

## Setup
Run this Vanilla Javascript project with `npm run build-serve`. It builds using Webpack and then runs main.js in a node environment, which is the server process. There is no mechanism listening to changes which auto-refreshes.

## Project Structure
As I used this project to learn about how Web Development works under the hood of common Frameworks, the mechanisms are very custom. This might suck for anyone who doesnt care about that, but if anyone cares, the code shows: 
- how a vanilla project is built using Webpack 
- a way of how to implement `Routing` using the browser environment interface, with the window object
- how to implement `lazy loading` of the HTML content and how it is cached on an app level until refresh. This also concerns JavaScript content using dynamic import calls

# To Be Continued ...