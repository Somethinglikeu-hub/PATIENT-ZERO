// Runs on a plain .NET runner. This is a syntax and contract check, not a Unity build.
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;

var types = new List<ClassDeclarationSyntax>();
foreach (var path in Directory.EnumerateFiles("UnityPrototype/Assets", "*.cs", SearchOption.AllDirectories))
{
    var options = new CSharpParseOptions(LanguageVersion.CSharp9, preprocessorSymbols: new[] { "UNITY_EDITOR" });
    var tree = CSharpSyntaxTree.ParseText(File.ReadAllText(path), options, path);
    foreach (var error in tree.GetDiagnostics().Where(d => d.Severity == DiagnosticSeverity.Error))
        throw new InvalidDataException(error.ToString());
    types.AddRange(tree.GetRoot().DescendantNodes().OfType<ClassDeclarationSyntax>());
}

// MeleeCombat resolves the parent by interface. A Hit method alone is insufficient.
foreach (var name in new[] { "MutantAI", "TreeChoppable" })
{
    var target = types.Single(t => t.Identifier.ValueText == name);
    if (target.BaseList?.Types.Any(b => b.Type.ToString() == "IHittable") != true)
        throw new InvalidDataException(name + " must implement IHittable");
    if (!target.Members.OfType<MethodDeclarationSyntax>().Any(m => m.Identifier.ValueText == "Hit"
        && m.ParameterList.Parameters.Count == 0 && m.ReturnType.ToString() == "void"
        && m.Modifiers.Any(SyntaxKind.PublicKeyword)))
        throw new InvalidDataException(name + " needs public void Hit()");
}
Console.WriteLine($"Parsed {types.Count} classes and verified the melee targets.");
